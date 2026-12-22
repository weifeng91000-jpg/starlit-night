import { keepsake,type ChapterCard } from './keepsake'
import {fieldnotes} from './fieldnotes'
import {printPostcard} from './postcard'
import type {SealGoal} from './marks'

type Book=Parameters<typeof keepsake.describe>[0]
type Actor={speak:(part:number,text:string)=>void;dispose:()=>void}
interface Context{
  book:Book
  initial:number
  stageName:(n:number)=>string
  goal:(n:number)=>SealGoal
  by:(n:number)=>{name:string}
  icon:(slug:string,size:number)=>string
  asset:(slug:string)=>string
  portrait:(hero:number)=>string
  actor:(node:HTMLElement,id:number,active:()=>boolean)=>Actor
  save:()=>void
  sfx:(kind:string)=>void
  music:(hero:number)=>void
  toast:(text:string)=>void
  travel:(stage:number)=>void
  shoot:(s:ChapterCard)=>void
}
type Page='story'|'goals'
const num=(n:number)=>String(n).padStart(2,'0')
const stars=(s:ChapterCard)=>s.ids.map(n=>s.seals.includes(n)?'★':'☆').join(' ')
const btn=(key:string,label:string,css:string,attrs='')=>
  `<button type="button" class="${css}" data-trip="${key}" ${attrs}>${label}</button>`
const keyOf=(book:Book,hero:number)=>{
  const cards=keepsake.all(book).filter(s=>s.hero===hero)
  return cards.find(s=>s.open&&s.replies.length<2)||cards.find(s=>s.open)||cards[0]!
}
function invite(book:Book|undefined,hero:number,icon:Context['icon']){
  if(!book?.cleared)return ''
  const site=keyOf(book,hero)
  const own=keepsake.all(book).filter(x=>x.hero===hero&&x.open)
  const read=own.reduce((v,c)=>v+c.replies.length,0)
  return `<button class="tv-invite" onclick="G.postcards(${site.chapter},${hero})">
    ${icon('map',23)}<b>旅途明信片</b><span>${own.length?'题词 '+read+' / 4':'星印 '+site.count+' / 5'}　·　${site.title}</span>${icon('next',15)}</button>`
}
function mount(root:HTMLElement,ctx:Context){
  const {book,by,icon,asset,goal}=ctx
  let site=keepsake.describe(book,ctx.initial)??keepsake.describe(book,1)!
  let selected=site.last, page:Page=site.open?'story':'goals'
  let actor:Actor|null=null,closed=false
  let revision=0,link='',frameReturn:HTMLElement|null=null
  const stamp=(s:ChapterCard)=>s.open?'view'+s.garden+'.webp':'isle'+s.chapter+'.webp'
  root.classList.add('tv')
  function setFrameInert(on:boolean){
    const album=root.querySelector<HTMLElement>('.tv-album')
    if(album)album.inert=on
    const topBar=globalThis.document?.querySelector?.<HTMLElement>('#bar')
    if(topBar)topBar.inert=on
  }
  function retire(){
    revision++
    actor?.dispose()
    actor=null
    if(link){URL.revokeObjectURL(link);link=''}
    frameReturn=null
    setFrameInert(false)
    root.querySelector('dialog')?.close()
  }
  function tabs(){
    return `<nav class="tv-tabs" aria-label="旅途景点">${keepsake.all(book).map(s=>
      btn('chapter-'+s.chapter,`<img src="${asset(stamp(s))}" alt="">
        <span><small>${num(s.chapter)}　${s.open?by(s.hero).name:'★ '+s.count+'/5'}</small><b>${s.title}</b></span>
        ${s.open&&s.replies.length<2?'<i></i>':''}`,
        s.open?'':'tv-closed',`aria-pressed="${s.chapter===site.chapter}" aria-label="第 ${s.chapter} 章 ${s.title}，${s.open?'已开启，题词 '+s.replies.length+' / 2':'尚未开启，星印 '+s.count+' / 5'}"`)
      ).join('')}</nav>`
  }
  function picture(){
    const l=fieldnotes[site.chapter-1]!
    const words=l.turns[selected-1]
    return `<div class="tv-print ${site.open?'':'tv-shut'}">
      <div class="tv-landscape">
        <img src="${asset(stamp(site))}" alt="${site.open?site.title:'第 '+site.chapter+' 章远征地图'}">
        <div class="tv-cancel" aria-hidden="true">✦<strong>${num(site.chapter)} / 06</strong>✦</div>
        <div class="tv-scapetitle"><b>${site.title}</b><small>${l.place}　·　${l.time}</small></div>
        ${site.open?btn('enlarge',icon('full',19),'tv-large','aria-label="欣赏布景"'):''}
      </div>
      <div class="tv-paper">
        <p>${site.open?words?.caption||'一张还没写上题词的明信片。':site.reason+'，解锁这张明信片和留影布景。'}</p>
        <div><span>${stars(site)}</span><b>${by(site.hero).name}</b></div>
      </div>
    </div>`
  }
  function goals(){
    return `<article class="tv-goals">
      <div class="tv-greet"><span>第 ${site.chapter} 章　·　星印 ${site.count} / 5</span>
      ${site.open?btn('story','看明信片 '+icon('next',14),'tv-pill'):''}</div>
      <h2>${site.open?site.complete?'亲笔寄语已收录':'收齐星印，读她的附言':'点亮旅途星印'}</h2>
      <p>每关都能在普通远征中补取。赢下本场并完成对应目标即可。${site.open?'':'本章通关且集齐三枚，即可来此留影。'}</p>
      <div class="tv-stages">${site.ids.map((n,i)=>{
        const done=site.seals.includes(n),wait=n>book.cleared+1
        return btn('stage-'+n,`<span>${done?'★':wait?icon('lock',15):'☆'}</span>
          <b>${site.chapter}-${i+1}　${ctx.stageName(n)}<small>${goal(n).title}</small></b>${icon('next',16)}`,
          done?'tv-lit':'',wait?'disabled':'')
      }).join('')}</div>
      ${site.ids[0]!>book.cleared+1?btn('stage-'+(book.cleared+1),'前往当前关　'+ctx.stageName(book.cleared+1),'tv-primary'):''}
    </article>`
  }
  function story(){
    const l=fieldnotes[site.chapter-1]!
    const r=l.turns[selected-1]
    const hero=site.hero
    return `<article class="tv-events">
      <div class="tv-greet"><span>同行题词　${site.replies.length} / 2</span>${btn('goals','★ 星印 '+site.count+' / 5 '+icon('next',14),'tv-pill')}</div>
      <div class="tv-person">
        ${btn('repeat','<span class="tv-live">'+ctx.portrait(hero)+'</span>','tv-face','aria-label="重现'+by(hero).name+'的表情"')}
        <div><small>${l.time}</small><h2>${by(hero).name}</h2></div>
      </div>
      <p>${r?r.action:l.meet}</p>
      <blockquote>「${r?r.line:l.ask}」</blockquote>
      ${r?`<div class="tv-hand">${site.complete?l.ps:'收齐本章五枚星印，读她的亲笔附言。'}</div>
        <div class="tv-replies">${btn('again',icon('rewind',17)+' 重选回应','tv-alt')}
        ${btn('print','保存明信片 '+icon('next',16),'tv-primary')}</div>`:
        `<div class="tv-choices">${l.turns.map((o,i)=>btn('answer-'+(i+1),
          `<span>${site.replies.includes(i+1)?icon('check',17):'◇'}</span>${o.choice}${icon('next',14)}`,'tv-answer')).join('')}</div>`}
    </article>`
  }
  function draw(focus=true){
    retire()
    const chapter=site.chapter
    ctx.music(site.hero)
    root.style.setProperty('--tv-tint',chapter%3===1?'#f1b686':chapter%3===2?'#9edce6':'#efb2c6')
    root.innerHTML=`<div class="tv-haze"><img alt="" src="${asset(stamp(site))}"></div>
      <div class="tv-album">${tabs()}
      <div class="tv-spread">
        <section class="tv-left">${picture()}
        ${site.open?`<div class="tv-photo">${btn('shoot',icon('coat',18)+' 在这里拍照　·　3D 留影 '+icon('next',16),'tv-camera')}</div>`:''}
        </section>${page==='story'?story():goals()}
      </div></div><dialog aria-label="景点预览" class="tv-frame"></dialog>`
    root.scrollTop=0
    const rail=root.querySelector<HTMLElement>('.tv-tabs')!
    const tab=rail.querySelector<HTMLButtonElement>('[aria-pressed=true]')!
    rail.scrollLeft=tab.offsetLeft-(rail.clientWidth-tab.offsetWidth)/2
    const node=root.querySelector<HTMLElement>('.tv-live')
    if(node){
      actor=ctx.actor(node,site.hero,()=>!closed&&!root.querySelector('dialog[open]'))
      speak()
    }
    const target=focus?root.querySelector<HTMLElement>('.tv-events button.tv-answer,.tv-events button.tv-alt,.tv-stages button:not([disabled])'):null
    target?.focus({preventScroll:true})
  }
  function speak(){
    const letter=fieldnotes[site.chapter-1]!
    actor?.speak(-1,letter.turns[selected-1]?.line??letter.ask)
  }
  function view(url:string,print:boolean){
    const box=root.querySelector('dialog')!
    frameReturn=globalThis.document?.activeElement as HTMLElement|null
    box.setAttribute('aria-label',print?'明信片预览':'欣赏布景')
    const file=site.title+'-'+by(site.hero).name+'-'+selected+'.png'
    box.innerHTML=`<img src="${url}" alt="${site.title}${print?'明信片':''}"><div>${btn('close','返回','tv-alt')}
      ${print?`<a class="tv-primary" href="${url}" download="${file}">下载 PNG · 1800 × 1200</a>`:
        btn('shoot','在这里留影','tv-primary')}</div>`
    box.onclose=()=>{
      setFrameInert(false)
      if(link){URL.revokeObjectURL(link);link=''}
      const backEl=frameReturn
      frameReturn=null
      if(!closed&&backEl?.isConnected)backEl.focus?.({preventScroll:true})
    }
    setFrameInert(true)
    box.showModal()
  }
  async function print(b:HTMLButtonElement){
    const serial=revision
    b.disabled=true
    try{
      const blob=await printPostcard({site,hero:by(site.hero).name,choice:selected,letter:fieldnotes[site.chapter-1]!},asset)
      if(closed||serial!==revision)return
      link=URL.createObjectURL(blob)
      view(link,true)
    }catch{
      if(!closed&&serial===revision)ctx.toast('未能生成图片，题词已保留，请稍后再试。')
    }finally{b.disabled=false}
  }
  function click(e:Event){
    const b=(e.target as Element).closest<HTMLButtonElement>('button[data-trip]')
    if(!b||!root.contains(b)||b.disabled)return
    const [key,raw]=b.dataset.trip!.split('-'),n=Number(raw)
    const box=root.querySelector('dialog')!
    if(box.open&&!box.contains(b))return
    ctx.sfx(key==='answer'||key==='chapter'?'page':'tap')
    if(key==='close')return box.close()
    if(key==='chapter'){
      const fresh=keepsake.describe(book,n)
      if(!fresh)return
      site=fresh;selected=fresh.last
      page=site.open?'story':'goals'
      return draw(false)
    }
    if(key==='stage'&&n>=1&&n<=30&&n<=book.cleared+1)return ctx.travel(n)
    if(!site.open)return
    if(key==='goals'){page='goals';return draw(false)}
    if(key==='story'){page='story';return draw(false)}
    if(key==='repeat')return speak()
    if(key==='enlarge')return view(asset(stamp(site)),false)
    if(key==='print'&&selected)return void print(b)
    if(key==='shoot')return ctx.shoot(site)
    if(key==='again'){selected=0;return draw()}
    if(key==='answer'&&!selected&&page==='story'&&(n===1||n===2)){
      if(keepsake.respond(book,site.chapter,n))ctx.save()
      site=keepsake.describe(book,site.chapter)!
      selected=n
      draw()
    }
  }
  function onKey(e:KeyboardEvent){
    if(closed||e.altKey||e.ctrlKey||e.metaKey||e.isComposing||e.repeat)return
    if(globalThis.document?.querySelector?.('dialog[open]'))return
    if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
      const nextCh=((site.chapter-1+(e.key==='ArrowRight'?1:5))%6)+1
      const fresh=keepsake.describe(book,nextCh)
      if(!fresh)return
      e.preventDefault()
      ctx.sfx('page')
      site=fresh;selected=fresh.last
      page=site.open?'story':'goals'
      draw(false)
      return
    }
    if(!site.open)return
    if(page==='story'&&!selected&&(e.key==='1'||e.key==='2')){
      const n=Number(e.key)
      e.preventDefault()
      ctx.sfx('page')
      if(keepsake.respond(book,site.chapter,n))ctx.save()
      site=keepsake.describe(book,site.chapter)!
      selected=n
      draw()
      return
    }
    if(page==='story'&&selected&&e.key==='Backspace'){
      e.preventDefault()
      ctx.sfx('tap')
      selected=0
      draw()
      return
    }
    if(e.key==='g'||e.key==='G'){
      e.preventDefault()
      ctx.sfx('tap')
      page=page==='story'?'goals':'story'
      draw(false)
    }
  }
  root.addEventListener('click',click)
  globalThis.document?.addEventListener?.('keydown',onKey)
  draw(false)
  return {
    back(){
      const box=root.querySelector('dialog')
      if(box?.open){box.close();return true}
      if(site.open&&page==='goals'){page='story';draw(false);return true}
      return false
    },
    dispose(){
      closed=true
      retire()
      root.removeEventListener('click',click)
      globalThis.document?.removeEventListener?.('keydown',onKey)
    },
  }
}
export const travel=Object.freeze({mount,invite})
