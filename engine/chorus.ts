import { songs, type DuetStory } from './libretto'
import { lesson } from './lesson'
import type { EncoreGame } from './encore'
import type { Card, Element } from './contracts'
import type { After, Frame } from './trace'
import type { duetOpen, rememberDuet, arrangeDuet, heard, teamDuet } from './duet'

type Account=Parameters<typeof duetOpen>[0] & {
  campaign:{deck:string;team:number[];duet?:number}
  pool:{owned:number[];tickets:number}
}
type Duets={
  ids:number[];team:typeof teamDuet;crew(id:number):number[]
  open:typeof duetOpen;heard:typeof heard;remember:typeof rememberDuet;arrange:typeof arrangeDuet
  equip(st:Account,id:number):boolean;effect(id:number,previous:Element):string
  card(id:number):Card
}
interface Hero {name:string;element:Element}
interface Rules {
  duets:Duets
  encore:EncoreGame
  heroes:Record<number,Hero>
  stages:{cards:Card[]}[]
  rehearse(frame:Frame,index:number):{player:After;enemy:After}|null
  tactics(st:Account,id:number):{options:{id:string;unlocked:boolean}[]}
  deckCards(key:string,p:Account['campaign']):Card[]
}
interface Actor {
  speak(index:number,text:string):void
  dispose():void
}
type Icon=(name:string,size:number)=>string
type Asset=(key:string)=>string
interface Context {
  st:Account;id:number;C:Rules;asset:Asset;tones:string[];icon:Icon
  by(id:number):Hero
  actor(node:HTMLElement,n:number,active:()=>boolean):Actor
  save():unknown
  portrait(n:number):string
  map():void
  invite(id:number,pair:number):void
  summon(pair:number):void
  sfx(event:string):void
  music(hero:number):void
  toast(line:string):void
}
const score=(id:number):DuetStory=>songs[id]!
const instrument=(id:number,asset:Asset)=>`<img alt="" src="${asset('pair'+id+'.webp')}">`
function invite(st:Account,C:Rules,source:number,asset:Asset,icon:Icon){
  const D=C.duets
  const pairs=D.ids.filter(n=>D.crew(n).includes(source))
  const id=pairs.find(n=>D.open(st,n)&&!D.heard(st,n).length)??pairs.find(n=>D.open(st,n))??pairs[0]!
  if(!id)return ''
  const collected=pairs.reduce((n,i)=>n+D.heard(st,i).length,0)
  return `<button class="cho-invite" onclick="G.concert(${id},${source})">
    <span>${pairs.map(n=>instrument(n,asset)).join('')}</span><b>双人合奏</b><span>${collected?'尾声 '+collected+' / 4':D.open(st,id)?'新邀约 · '+score(id).title:'查看曲目与邀约条件'}</span>${icon('next',16)}</button>`
}
// A controlled second beat. Use the very same code as a live preview. The
// object deliberately has neither a draw pile nor a writable campaign handle.
function listen(C:Rules,id:number,lead:number) {
  const card=C.duets.card(id)
  if(!card || !C.duets.crew(id).includes(lead))return null
  const intent=C.stages[0]!.cards[0]!
  const frame:Frame={round:1,turn:2,stageId:1,index:0,boost:false,hand:[card],intent,
    player:{hp:14,maxHp:26,shield:0,charge:0,last:C.heroes[lead]!.element},
    enemy:{hp:26,maxHp:26,shield:3,charge:0,last:''},
  }
  const result=C.rehearse(frame,0)
  return result&&{frame,...result}
}
const button=(cmd:string,text:string,cls='',extra='')=>
  `<button type="button" class="${cls}" data-song="${cmd}" ${extra}>${text}</button>`
function mount(root:HTMLElement,ctx:Context){
  const {asset,st,by,C,portrait,save,sfx,tones,icon}=ctx
  const D=C.duets,p=st.campaign
  let id=D.ids.includes(ctx.id)?ctx.id:D.team(p.team)||D.ids[0]!
  let song=score(id),crew=D.crew(id),lead=crew[0]!,at=0,speaker=0
  let page:'hub'|'verse'|'choice'|'solo'|'end'|'confirm'|'lesson'='hub'
  let alive=true
  const actors=new Map<number,Actor>()
  const tag=(n:number)=>by(n).name
  const pair=(c:number[])=>c.map(tag).join(' & ')
  const element=(n:number)=>C.heroes[n]!.element
  const open=()=>D.open(st,id)
  const got=()=>D.heard(st,id)
  const art=(a:number)=>instrument(a,asset)
  const active=()=>p.duet===id
  const scene=()=>root.querySelector<HTMLElement>('.cho-cast')!
  const body=()=>root.querySelector<HTMLElement>('.cho-sheet')!
  const prompt=(cmd:string,title:string,kind=false)=>button(cmd,title,kind?'cho-primary':'cho-sub')
  const badges=(c:Card)=>`<span class="cho-stat">${c.element}　攻 ${c.attack}　盾 ${c.shield}</span>`
  const lab=lesson({st,asset,game:C.encore,sound:sfx,save,button,hub,focus,title:tag,error:ctx.toast,
    render(html){page='lesson';render(html)}})
  function release(){
    for(const actor of actors.values())actor.dispose()
    actors.clear()
  }
  function setup(){
    release()
    speaker=lead
    root.className='extension cho'
    root.style.setProperty('--cho-view','url("'+asset('view'+song.setting+'.webp')+'")')
    root.innerHTML=`<div class="cho-house">
      <nav class="cho-tabs" aria-label="三首合奏">${D.ids.map(n=>{
        const size=D.heard(st,n).length
        return button('tab-'+n,art(n)+`<span><b>${D.card(n).name}</b><small>${pair(D.crew(n))}</small></span>
          <i>${!D.open(st,n)?icon('lock',16):size+' / 2'}</i>`,'',`aria-pressed="${id===n}"`)
      }).join('')}</nav>
      <div class="cho-board"><div class="cho-cast">${crew.map(n=>`<div class="cho-actor" style="--ink:${tones[n]}" data-role="${n}">
        <div class="cho-plate">${portrait(n)}</div><span>${tag(n)}</span></div>`).join('')}
        <div class="cho-place">${icon('star',15)} ${song.where}　${song.time}</div>
        <div class="cho-intro"><i>其 ${['一','二','三'][D.ids.indexOf(id)]}　/　双人邀约</i><h1>${song.title}</h1><p>${song.blurb}</p></div></div>
        <section class="cho-sheet"></section></div></div>`
    for(const n of crew){
      const node=root.querySelector<HTMLElement>(`[data-role="${n}"] .cho-plate`)!
      actors.set(n,ctx.actor(node,n,()=>speaker===n&&alive&&!document.querySelector('dialog[open]')))
    }
    ctx.music(lead)
    hub()
  }
  function focus(n:number,text=''){
    if(n)speaker=n
    const panel=scene()
    for(const a of panel.querySelectorAll<HTMLElement>('.cho-actor')){
      const playing=Number(a.dataset.role)===n
      a.classList.toggle('cho-lit',playing)
      a.classList.toggle('cho-hush',!!n&&!playing&&page!=='hub')
    }
    if(n&&text)actors.get(n)?.speak(-1,text)
  }
  function render(html:string){
    root.dataset.play=page
    const node=body()
    node.innerHTML=html
    node.scrollTop=0
    root.scrollTop=0
  }
  function dryRun(){
    const out=listen(C,id,lead)!
    const {player:u,enemy:v,frame}=out
    const caption=frame.intent
    const hp=(label:string,k:number,v:number)=>`<span>${label}<strong>${k} <i>→</i> ${v}</strong></span>`
    return `<div class="cho-stand" aria-live="polite"><span>试奏 · 对阵「${caption.name}」${caption.element}　攻 ${caption.attack} / 盾 ${caption.shield}　原有盾 ${frame.enemy.shield}</span>
    <div class="cho-after">${hp('我方生命',frame.player.hp,u.hp)}${hp('对方生命',frame.enemy.hp,v.hp)}
    <span>我方剩盾<strong>${u.shield}</strong></span><span>下拍蓄势<strong>${u.charge}</strong></span></div>
    <p>${[u.damage+' 伤害',u.heal?'治疗 '+u.heal:'',u.reflected?'含反伤 '+u.reflected:'',u.pierce?'穿盾':'',u.blocked?'格挡 '+u.blocked:''].filter(Boolean).join(' · ')}</p></div>`
  }
  function routes(){
    const c=D.card(id)
    return `<h4>前一拍，谁先领奏？<small>点选试算</small></h4>
    <div class="cho-leads">${crew.map(n=>button('lead-'+n,
      `<span>${tag(n)} <i>${element(n)} → ${c.element}</i></span><b>${D.effect(id,element(n))}</b>`,
      '',`style="--ink:${tones[n]}" aria-pressed="${lead===n}"`)).join('')}</div>`
  }
  function actions(){
    if(!open()){
      const missing=crew.find(n=>!st.pool.owned.includes(n))
      const need=crew.filter(n=>!C.tactics(st,n).options.some(o=>o.id==='echo'&&o.unlocked))
      const help=missing?'先结契'+tag(missing)+'，再解锁两人的回忆。':'分别收录她们的私笺，或通关远征 1-5。'
      return `<p class="cho-note">${icon('lock',14)} ${help}</p><div class="cho-ops">${prompt('map','前往远征')+
        (missing?prompt('summon','契约召唤',true):need.map(n=>prompt('invite-'+n,'邀约'+tag(n),true)).join(''))}</div>`
    }
    const ready=got().length
    const note=p.battle?'战斗进行中，可听曲、试奏。结算后方可换牌。':
      ready?'前一拍的元素决定效果。合奏占第 4 张战术牌。':'任一尾声解锁完整合奏牌，两人好感各 +3。'
    return `<p class="cho-note">${note}</p><div class="cho-ops">
      ${prompt('start',icon(ready?'rewind':'mail',18)+(ready?'重温邀约':'赴双人邀约'),!ready||!!p.battle)}
      ${ready&&!p.battle?prompt('confirm',active()?'卸下合奏':'编入队伍',!active()):''}</div>`
  }
  function hub(){
    page='hub'
    const card=D.card(id)
    render(`<div class="cho-org"><div class="cho-relic">${art(id)}</div><div>
      <small>${active()?'正在使用':got().length?'已收录':'合奏牌'}　·　${got().length} / 2 尾声</small>
      <h2>${card.name}</h2>${badges(card)}</div></div>
      ${routes()}<div class="cho-demo">${dryRun()}</div>${actions()}
      ${got().length?`<div class="cho-replay">${crew.map(n=>got().includes(n)?
        button('replay-'+n,icon('play',12)+' '+song.solo[n]!.title):`<span>${tag(n)}领奏 · 未听</span>`).join('')}</div>`:''}
      ${lab.links(id)}`)
    focus(lead)
  }
  function preview(n:number){
    if(!crew.includes(n))return
    lead=n
    for(const b of root.querySelectorAll('[data-song^="lead-"]'))b.setAttribute('aria-pressed',String(b.getAttribute('data-song')==='lead-'+n))
    root.querySelector('.cho-demo')!.innerHTML=dryRun()
    focus(n)
    sfx('duet'+(id*10+n))
  }

function line() {
    const solo=page==='solo'
    const lines=solo?song.solo[lead]!.lines:song.opening
    const [n,text]=lines[at]!
    const who=n?tag(n):song.where
    const last=at===lines.length-1
    render(`<div class="cho-linehead"><small>${song.title}　·　${solo?tag(lead)+'领奏':'序曲'}　${at+1} / ${lines.length}</small>
      <div>${button('previous',icon('back',15)+' 上句','',!solo&&!at?'disabled':'')}
      ${button('skip',solo?'听到尾声':'前往选择')}</div></div>
      ${button('next',`<span class="cho-name" style="--ink:${n?tones[n]:'var(--gold)'}">${who}</span>
      <span class="cho-verse" aria-live="polite">${text}</span>
      <span class="cho-more">${last?(solo?'收录尾声':'轮到你了'):'继续'} ${icon('next',18)}</span>`,'cho-talk')}
      <div class="cho-meter"><i style="width:${100*(at+1)/lines.length}%"></i></div>`)
    focus(n,text)
  }
  function question(){
    page='choice'
    render(`<div class="cho-linehead"><small>${song.title}　·　选择领奏</small>
      ${button('previous',icon('back',15)+' 上句')}</div>
      <h3>${song.question}</h3><div class="cho-pick">${crew.map(n=>button('choose-'+n,`<span>${song.solo[n]!.choice}</span>
        <small>${got().includes(n)?'已听 · '+song.solo[n]!.title:'前'+element(n)+' · '+D.effect(id,element(n))}</small>${icon(got().includes(n)?'check':'next',16)}`,
        '',`style="--ink:${tones[n]}"`)).join('')}</div>
        <p class="cho-note">两种选择都能解锁完整卡牌，另一种尾声可再赴约收录。</p>`)
    focus(0)
  }
  function begin(n:number){
    if(!crew.includes(n)||!open())return
    lead=n
    page='solo'
    at=0
    ctx.music(lead)
    sfx('duet'+(id*10+lead))
    line()
  }
  function complete(){
    const reward=D.remember(st,id,lead)
    if(!reward)return hub()
    if(reward.fresh){
      save()
      const count=root.querySelector(`[data-song="tab-${id}"] i`)
      if(count)count.textContent=got().length+' / 2'
    }
    page='end'
    const part=song.solo[lead]!
    const card=D.card(id)
    const line=part.lines.at(-1)!
    sfx(reward.first?'win':'duet'+(id*10+lead))
    render(`<div class="cho-fine"><div class="cho-relic">${art(id)}</div>
      <small>${reward.fresh?'新尾声':'尾声重温'}　·　${got().length} / 2</small>
      <h2>${part.title}</h2><p>${line[1]}</p>
      <h4>${reward.first?'解锁合奏':'合奏'} · ${card.name}</h4>
      <span>${reward.first?pair(crew)+'　好感各 +3':'前'+element(lead)+' · '+D.effect(id,element(lead))}</span>
      <div class="cho-ops">${prompt('hub','回到曲目')+prompt('reprise','重选领奏')+
        (!p.battle&&!active()?prompt('confirm','编入队伍',true):'')}</div>${lab.links(id)}</div>`)
    focus(lead)
  }
  function confirm(){
    if(!got().length||p.battle)return
    page='confirm'
    const old=C.deckCards(p.deck,p)[3]!
    const nu=active()?C.deckCards(p.deck,{...p,duet:0})[3]!:D.card(id)
    const change=!active()&&D.team(p.team)!==id
    const oldPair=pair(p.team),newPair=change?pair(crew):oldPair
    const row=(heading:string,label:string,c:Card)=>`<div class="cho-slot">
      <small>${heading} · ${label}</small><strong>${c.name} ${badges(c)}</strong></div>`
    render(`<small>远征 · 第四张战术牌</small><h2>${active()?'卸下合奏':change?'换人并编入合奏':'编入合奏'}</h2>
      ${row('当前',oldPair,old)}${row('调整后',newPair,nu)}
      <p class="cho-note">${active()?'恢复原牌组的第四张牌。可随时重新装备。':
      '合奏与信物、伙伴援护共用一个位置。换走搭档时自动卸下，已经收录的尾声会保留。'}</p>
      <div class="cho-ops">${prompt('hub','暂不调整')+prompt('apply',active()?'确定卸下':change?'确定换队并装备':'确定装备',true)}</div>`)
    focus(0)
  }
  function apply(){
    if(page!=='confirm')return
    const remove=active()
    if(!(remove?D.equip(st,0):D.arrange(st,id)))return hub()
    save()
    sfx('magic')
    ctx.map()
    ctx.toast((remove?'已卸下':'已装备')+' · '+D.card(id).name)
  }
  function back(){
    if(page==='hub')return false
    hub()
    return true
  }
  function advance(){
    if(page==='verse'){
      if(++at<song.opening.length)line()
      else question()
    }else if(page==='solo'){
      if(++at<song.solo[lead]!.lines.length)line()
      else complete()
    }
  }
  function previous(){
    if(page==='choice'){
      page='verse'
      at=song.opening.length-1
      line()
    }else if(at>0){at--;line()}
    else if(page==='solo')question()
  }
  function click(e:Event){
    const b=(e.target as HTMLElement)?.closest<HTMLButtonElement>('button[data-song]')
    if(!alive||!b||!root.contains(b)||b.disabled)return
    const [cmd,value]=b.dataset.song!.split('-')
    const n=Number(value)
    if(cmd?.startsWith('lab'))return lab.act(cmd,n)
    if(cmd==='hub')return hub()
    if(cmd==='confirm')return confirm()
    if(cmd==='apply')return apply()
    if(cmd==='next')return advance()
    if(cmd==='previous')return previous()
    if(cmd==='skip'){
      if(page==='verse')question()
      else if(page==='solo')complete()
      return
    }
    if(cmd==='choose'||cmd==='replay')return begin(n)
    if(cmd==='reprise')return question()
    if(page!=='hub')return
    if(cmd==='tab'&&D.ids.includes(n)&&n!==id){
      id=n
      song=score(id)
      crew=D.crew(id)
      lead=crew[0]!
      setup()
    }else if(cmd==='lead')preview(n)
    else if(cmd==='start'&&open()){page='verse';at=0;line()}
    else if(cmd==='map')ctx.map()
    else if(cmd==='summon')ctx.summon(id)
    else if(cmd==='invite'&&crew.includes(n)&&st.pool.owned.includes(n))ctx.invite(n,id)
  }
  function key(e:KeyboardEvent){
    if(!alive||e.altKey||e.metaKey||e.ctrlKey||e.repeat||document.querySelector('dialog[open]'))return
    if((e.key==='1'||e.key==='2')&&(page==='choice'||page==='hub')){
      const n=crew[Number(e.key)-1]!
      if(page==='choice')begin(n)
      else preview(n)
    }else if((page==='solo'||page==='verse'||page==='choice')&&e.key==='ArrowLeft')previous()
    else if((page==='verse'||page==='solo')&&(e.key==='ArrowRight'||((e.key===' '||e.key==='Enter')&&
      !(e.target as HTMLElement)?.closest('button:focus-visible')))){
      e.preventDefault()
      advance()
    }
  }
  function dispose(){
    alive=false
    root.removeEventListener('click',click)
    document.removeEventListener('keydown',key)
    release()
  }
  setup()
  root.addEventListener('click',click)
  document.addEventListener('keydown',key)
  return {dispose,back}
}
export const chorus=Object.freeze({mount,invite,listen})

