import type { Homeward,DateCard } from './homeward'
import { cardface } from './cardface'
import { favors } from './favors'
import type { Card } from './contracts'

type Account=Parameters<Homeward['list']>[0]&{campaign?:{battle?:unknown}}
type Icon=(key:string,px:number)=>string
type Actor={speak:(part:number,text:string)=>void;dispose:()=>void}
interface Port {
  st:Account;book:Homeward;initial:number
  asset:(file:string)=>string;icon:Icon;thumbnail:(id:number)=>string
  actor?:(el:HTMLElement,id:number,active:()=>boolean)=>Actor
  by:(id:number)=>{name:string}
  portrait:(id:number)=>string
  current:(id:number)=>Card&{desc:string}
  wear:(id:number,key:string)=>boolean
  stageName:(id:number)=>string
  map:(id:number)=>void
  save:()=>void;sfx:(id:string)=>void;music:(id:number)=>void;toast:(text:string)=>void
}
const tap=(key:string,text:string,cls:string,attrs='')=>
  `<button type="button" class="${cls}" data-homeward="${key}" ${attrs}>${text}</button>`
const aria=(on:boolean)=>'aria-pressed="'+on+'"'
const mark=(n:number)=>Math.ceil(n/5)+'-'+((n-1)%5+1)
const stars=(c:Card)=>[c.attack&&'攻 '+c.attack,c.shield&&'盾 '+c.shield,c.heal&&'疗 '+c.heal].filter(Boolean).join('　')
const pending=(s:DateCard)=>s.open&&!s.read
const byHero=(list:DateCard[],hero:number)=>list.filter(s=>s.hero===hero)
function first(group:DateCard[]){
  return group.find(pending)||group.find(s=>!s.open)||group[0]!
}
export function invite(list:DateCard[],hero:number,icon:Icon){
  const group=byHero(list,hero),who=group.find(pending)
  const found=group.filter(s=>s.read).length
  return `<button class="hw-invite" onclick="G.homeward(${who?.code||first(group).code},${hero})">
    ${icon('heart',20)}<b>归航邀约</b><span>${who?'待赴 · '+who.title:'专属牌 '+found+' / 2'}</span>${icon('next',15)}</button>`
}
// The equipped card, not the order in which the player happened to replay
// the scenes, determines her greeting on the character page.
function greeting(st:Account&{campaign?:{tactics?:Record<number,string>}},hero:number){
  const key=st.campaign?.tactics?.[hero]
  if(key!=='arc'&&key!=='bay')return ''
  const code=hero*10+(key==='arc'?1:2)
  const answered=st.homeward?.find(a=>a.code===code)?.answers[0]
  return answered?favors[code]?.turns[answered-1]?.[3]:''
}
function mount(root:HTMLElement,ctx:Port){
  const {st,book,asset,icon,by}=ctx
  const list=()=>book.list(st)
  const find=(code:number)=>list().find(s=>s.code===code)
  let offer=find(ctx.initial)||first(list()),answer=0,gift=false,stopped=false
  let actor:Actor|null=null,compare=false,proof=false
  const label=(id:number)=>by(id).name
  const sigil=(c:Card)=>asset(cardface.art(c)||'arm'+c.hero+'.webp')
  const key=(s:string)=>root.querySelector<HTMLButtonElement>('[data-homeward="'+s+'"]')
  root.classList.add('hw')
  function speech(){
    const f=favors[offer.code]!
    return offer.open?(f.turns[answer-1]?.[2]||f.opening):offer.tip
  }
  function tabs(group:DateCard[]){
    return `<div class="hw-episodes" role="group" aria-label="归航篇目">${group.map(s=>
      tap('page-'+s.code,`<img src="${sigil(s.card)}" alt=""><span>${s.key==='arc'?'追潮':'归灯'}<small>${!s.open?'待达成':s.read?'已赴约':'待赴约'}</small></span>`,
      'hw-ep'+(pending(s)?' hw-pending':''),aria(offer.code===s.code)+' aria-label="'+s.title+'，'+s.card.name+'，'+
        (!s.open?'待达成':s.read?'已赴约':'待赴约')+'"')).join('')}</div>`
  }
  function art(){
    return `<section class="hw-visual">
        ${tap('whisper',`<span class="hw-live">${ctx.portrait(offer.hero)}</span>`,'hw-photo','aria-label="听'+label(offer.hero)+'轻声说话"')}
        <div class="hw-leaves" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>
        <div class="hw-quote" aria-live="polite"></div>
        <div class="hw-cast" role="group" aria-label="选择归航伙伴">${[1,2,3].map(id=>{
          const dot=byHero(list(),id).some(pending)
          return tap('lead-'+id,`<span>${ctx.thumbnail(id)}</span>${label(id)}${dot?'<i></i>':''}`,
            'hw-person',aria(id===offer.hero)+' aria-label="'+label(id)+(dot?'，有待赴邀约':'')+'"')
        }).join('')}</div>
      </section>`
  }
  function talent(c:Card&{desc:string},title:string){
    return `<div class="hw-gain"><img alt="" src="${sigil(c)}"><div>
      <span><small>${title}</small><b>${c.name}</b><strong>${stars(c)}</strong></span>
      <p>${c.desc}</p></div></div>`
  }
  function page(){
    const {code,hero,beat,read,card}=offer
    const f=favors[code]!,choice=f.turns[answer-1]
    const name=label(hero),own=st.pool.owned.includes(hero)
    if(!beat){
      return `<div class="hw-unmet"><small>${icon('lock',15)} ${offer.gate||'赢下普通或传奇远征'}</small>
        <h3>${offer.condition}</h3><p>${offer.tip}</p>
        ${offer.gate?'<p>开启后，赢下符合条件的任一普通或传奇远征。</p>':''}
        ${own?'':'<p>首通 1-3 或召唤结契后，可安排'+name+'上阵。</p>'}</div>
        ${talent(card,'赴约解锁')}
        <div class="hw-row">${tap('map',st.campaign?.battle?'继续远征':'前往远征 '+icon('next',15),'hw-primary')}</div>`
    }
    const old=ctx.current(hero),equipped=old.id===card.id,busy=!!st.campaign?.battle
    const stamp=tap('proof',`${icon('star',15)} ${mark(beat.stage)} ${ctx.stageName(beat.stage)}　${beat.round} 局 ${beat.turn} 拍 · ${beat.name} ${icon('info',15)}`,
      'hw-happened','aria-expanded="'+proof+'" title="这次邀约如何触发"')+
      (proof?`<p class="hw-trigger">触发条件　${offer.condition}，并赢下整场战斗。</p>`:'')
    const body=`${stamp}<p class="hw-around">${choice?choice[1]:f.around}</p>
     <blockquote><b>${name}</b>「${speech()}」</blockquote>`
    if(!choice)return `${body}
      <div class="hw-answers">${f.turns.map(([words],i)=>tap('reply-'+(i+1),
         '<span>'+(beat.answers.includes(i+1)?icon('check',18):'◇')+'</span>'+words+icon('next',15),'hw-reply')).join('')}</div>
      <div class="hw-note">${read?'已解锁「'+card.name+'」 · 已读回应 '+beat.answers.length+' / 2':'首次回应解锁「'+card.name+'」　好感 +1'}</div>`
    return `${body}
      ${compare?talent(old,'当前第 4 张'):''}
      ${talent(card,gift?'好感 +1':equipped?'已装备':'已解锁')}
      <div class="hw-row">
        ${tap('again',icon('rewind',15)+' 换个回答','hw-alt')}
        ${equipped||busy?tap('map',busy?'继续战斗':'前往远征 '+icon('next',15),'hw-primary'):
          compare?tap('equip','替换「'+old.name+'」','hw-primary'):tap('compare','对比并装备 '+icon('next',15),'hw-primary')}
      </div>
      <div class="hw-note">${busy?'远征进行中，结束后可在专属战术里换牌。':equipped?'已放进第 4 张技能牌。回到大厅，听听她想起了什么。':
        compare?tap('dismiss','保留原技，收起对比','hw-cancel'):'只替换第 4 张技能牌，随时可以换回来。'}</div>`
  }
  function panel(focus='',voice=true){
    const container=root.querySelector<HTMLElement>('.hw-content')!
    const pages=list(),next=pages.find(s=>s.code!==offer.code&&pending(s))
    container.innerHTML=`<div class="hw-top">${tabs(byHero(pages,offer.hero))}
      <span>${next?tap('later','下一份邀约 '+icon('next',13),'hw-alt'):'已赴约 '+pages.filter(s=>s.read).length+' / 6'}</span></div>
      <div class="hw-text">
        <small class="hw-place">${offer.place}　·　${label(offer.hero)}</small>
        <h2>${offer.title}</h2>
        ${page()}
      </div>`
    if(voice&&offer.open)actor?.speak(-1,speech())
    if(focus)key(focus)?.focus?.({preventScroll:true})
  }
  function activate(s:DateCard){
    const different=offer.hero!==s.hero
    offer=s
    answer=s.beat?.answers[0]||0
    compare=gift=proof=false
    root.dataset.episode=String(s.code)
    root.dataset.actor=String(s.hero)
    root.style.setProperty('--hw-bg','url("'+asset('port'+(s.hero-1)+'.jpg')+'")')
    if(different||!root.querySelector('.hw-visual')){
      actor?.dispose()
      actor=null
      ctx.music(s.hero)
      root.innerHTML=`<div class="hw-book">${art()}<section class="hw-content" aria-live="polite"></section></div>`
      const live=root.querySelector<HTMLElement>('.hw-live')!
      if(ctx.actor)actor=ctx.actor(live,s.hero,()=>!stopped)
    }
    root.querySelector<HTMLElement>('.hw-quote')!.textContent=''
    root.scrollTop=0
    panel()
  }
  const click=(event:MouseEvent)=>{
    const control=(event.target as Element)?.closest<HTMLButtonElement>('button[data-homeward]')
    if(!control||stopped||!root.contains(control))return
    const [cmd,n]=control.dataset.homeward!.split('-')
    const code=Number(n),hero=offer.hero
    const focus=control.matches?.(':focus-visible')===true
    const prompt=root.querySelector<HTMLElement>('.hw-quote')!
    const already=!!prompt.textContent
    prompt.textContent=''
    if(cmd==='whisper'){
      if(already)return
      const reply=offer.open?favors[offer.code]!.aside:offer.condition
      actor?.speak(0,reply)
      prompt.textContent=reply
      return
    }
    if(cmd==='lead'||cmd==='page'||cmd==='later'){
      const target=cmd==='lead'?first(byHero(list(),code)):cmd==='page'?find(code):
        list().find(s=>s.code!==offer.code&&pending(s))
      if(target){
        activate(target)
        if(focus)key((cmd==='lead'?'lead-'+code:'page-'+target.code))?.focus?.({preventScroll:true})
      }
      return
    }
    if(cmd==='map')return ctx.map(hero)
    if(cmd==='proof'&&offer.open){
      proof=!proof
      panel('proof',false)
      return
    }
    if(cmd==='again'){
      answer=0
      gift=compare=false
      panel('reply-1')
      return
    }
    if(cmd==='reply'&&!answer){
      const result=book.answer(st,offer.code,code)
      if(!result)return
      if(result.fresh)ctx.save()
      if(result.first)ctx.sfx('heart')
      answer=code
      gift=result.first
      offer=find(offer.code)!
      panel(focus?'again':'')
      return
    }
    if(!offer.read||!answer)return
    if(cmd==='compare'||cmd==='dismiss'){
      compare=cmd==='compare'
      panel(compare?'equip':'compare',false)
      if(compare)key('equip')?.scrollIntoView?.({block:'nearest'})
    }
    if(cmd==='equip'&&compare){
      if(!ctx.wear(hero,offer.key))return ctx.toast('该局结束后才能换牌。')
      ctx.save()
      ctx.sfx('heart')
      compare=gift=false
      panel('map',false)
      ctx.toast(label(hero)+'已装备「'+offer.card.name+'」')
    }
  }
  const onKey=(e:KeyboardEvent)=>{
    if(stopped||e.altKey||e.ctrlKey||e.metaKey||e.isComposing||e.repeat)return
    if(globalThis.document?.querySelector?.('dialog[open]'))return
    if(offer.beat&&!answer&&(e.key==='1'||e.key==='2')){
      const code=Number(e.key)
      const result=book.answer(st,offer.code,code)
      if(!result)return
      e.preventDefault()
      if(result.fresh)ctx.save()
      if(result.first)ctx.sfx('heart')
      answer=code
      gift=result.first
      offer=find(offer.code)!
      panel('again')
      return
    }
    if(offer.read&&answer&&e.key==='Backspace'){
      e.preventDefault()
      answer=0
      gift=compare=false
      panel('reply-1')
      return
    }
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      e.preventDefault()
      const nextHero=((offer.hero-1+(e.key==='ArrowRight'?1:2))%3)+1
      const target=first(byHero(list(),nextHero))
      if(target)activate(target)
      return
    }
    if(e.key==='['||e.key===']'){
      const group=byHero(list(),offer.hero)
      const other=group.find(s=>s.code!==offer.code)
      if(other){e.preventDefault();activate(other)}
      return
    }
    if(e.key===' '&&!(e.target as Element)?.matches?.('button:focus-visible')){
      const prompt=root.querySelector<HTMLElement>('.hw-quote')
      if(prompt&&!prompt.textContent){
        e.preventDefault()
        const reply=offer.open?favors[offer.code]!.aside:offer.condition
        actor?.speak(0,reply)
        prompt.textContent=reply
      }
    }
  }
  root.addEventListener('click',click)
  globalThis.document?.addEventListener?.('keydown',onKey)
  activate(offer)
  function dispose(){
    stopped=true
    actor?.dispose()
    actor=null
    root.removeEventListener('click',click)
    globalThis.document?.removeEventListener?.('keydown',onKey)
  }
  return {dispose,back(){
    if(!compare)return false
    compare=false
    panel('compare',false)
    return true
  }}
}
export const returning=Object.freeze({mount,greeting,invite})

