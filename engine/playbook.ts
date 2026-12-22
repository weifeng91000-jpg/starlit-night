import type { Card, Element } from './contracts'
import type { FormationConfig as Kit,createFormation } from './formation'

type Records=ReturnType<typeof createFormation>
type State=Parameters<Records['list']>[0]
type Page=NonNullable<ReturnType<Records['preview']>>
type Foe={title:string;cards:Card[]}
type Art={
  btn:(action:string,title:string,style:string,attrs?:string)=>string
  icon:(id:string,size:number)=>string
  asset:(key:string)=>string
  label:(id:number)=>string
  badge:(id:number)=>string
  deck:(k:Kit)=>string
  shield:(ids:number[])=>number
  element:(e:Element,text:string,sz:number)=>string
  strong:Record<Element,Element[]>
  now:()=>Card[]
  target:()=>Foe
  body:(title:string,html:string,width:string)=>void
  jump:(key:string,top:boolean)=>void
  inspect:(cards:Card[])=>string
  awake:()=>boolean
  commit:()=>void
  exit:()=>void
  warn:(s:string)=>void
}
const handles=['','Ⅰ','Ⅱ','Ⅲ','Ⅳ']
type Decision='clear'|'replace'|'load'|null
/** Counts are taken from the public lists. No enemy order, odds, or private
 * cards enter the workshop. The starting guard always uses today's levels. */
export function matchup(before:Card[],after:Card[],foe:Card[],strong:Art['strong']){
  const counters=(list:Card[],e:Element)=>list.filter(c=>strong[c.element].includes(e)).length
  return Array.from(new Set(foe.map(c=>c.element)),el=>({
    el,n:foe.filter(c=>c.element===el).length,was:counters(before,el),now:counters(after,el),
  })).sort((a,b)=>b.n-a.n)
}
export function playbook(st:State,F:Records,p:Art){
  let slot=1,decision:Decision=null,showing=false
  const {btn,icon}=p
  const skip=()=>!p.awake()||!!st.campaign.battle
  const names=(k:Kit)=>k.team.map(p.label).join(' · ')
  const summary=(k:Kit)=>names(k)+'　'+p.deck(k)
  const primary=(cmd:string,label:string)=>btn('kit-'+cmd,label,'ft-action ft-gold')
  const side=(cmd:string,label:string)=>btn('kit-'+cmd,label,'kb-link')
  const kitArt=(id:number,open:boolean)=>`<img alt="" class="kb-chest" src="${p.asset('kit'+id+(open?'-open':'')+'.webp')}">`
  const accent=(a:number,b:number)=>b>a?'kb-better':b<a?'kb-fewer':''
  const delta=(a:number,b:number)=>a===b?'':'<b class="'+accent(a,b)+'"> → '+b+'</b>'
  const group=(conf:Kit,cs:Card[])=>conf.duet?'合奏 · '+cs[13]!.name:
    conf.reserve?p.label(conf.reserve)+'援护 · '+cs[13]!.name:conf.relic?'信物 · '+cs[13]!.name:
    conf.mix?'自组 · '+cs.slice(10,13).map(c=>c.name).join(' / '):'原组 · '+cs[13]!.name
  function sheet(current:Kit,entry:Page|null){
    const k=entry?.config||current,old=p.now(),cards=entry?.cards||old
    const enemy=p.target(),same=!entry||entry.active
    const near=matchup(old,cards,enemy.cards,p.strong)
    const section=k.team.map((id,i)=>`<div>${p.badge(id)}<div><span>${p.label(id)}</span>
      <small>${cards[i*5+3]!.name}</small></div></div>`).join('')
    const before=p.shield(current.team)
    const counts=near.map(({el,n,was,now})=>`<div>
       <span>${p.element(el,el,15)} ×${n}</span><strong>${was}${delta(was,now)}</strong>
       <i><em style="width:${100*now/cards.length}%"></em></i></div>`).join('')
    return `<div class="kb-box">
      <div class="kb-title"><b>${!entry?'待存入的阵容':entry.active?'正在使用':'查看阵容 '+handles[slot]}</b>
        <span>${icon('shield',16)}开场盾 ${before}${delta(before,p.shield(k.team))}</span></div>
      <div class="kb-pair">${section}<div>${icon('cards',24)}<div><span>${p.deck(k)}</span>
        <small>${group(k,cards)}</small></div></div></div>
      <div class="kb-versus"><div>
        <span>${enemy.title} · 敌方元素</span>
        <small>我方可克制的牌数${same?'':'　当前 → 切换后'}</small>
      </div><div class="kb-elements">${counts}</div></div>
      ${side('inspect',icon('eye',16)+' 查看完整牌组 · 14 张 '+icon('next',13))}
    </div>`
  }
  function draw(banner='',focus=''){
    if(skip())return
    const rows=F.list(st),entry=F.preview(st,slot)
    const current=st.campaign
    const tabs=rows.map(({slot:i,config:k,active})=>btn('kit-'+i,
      `${kitArt(i,!!k)}<div><span>${k?names(k):'空位 '+handles[i]}</span>
      <small>${active?'使用中 · ':''}${k?p.deck(k):'可存阵容'}</small></div>`,'kb-tab',
      `aria-label="阵容 ${i}　${k?summary(k):'空位'}${active?'，使用中':''}" aria-pressed="${i===slot}"`)).join('')
    const action=!entry?primary('save','存入阵容 '+handles[slot]):
      side('remove','清空')+(entry.active?primary('exit','返回地图'):side('write','保存当前到此处')+primary('apply','切换阵容'))
    const active=rows.find(r=>r.active)
    p.body('阵容册',`<div class="kb-here">
      <span>${icon('team',16)} 当前 · ${summary(current)}</span>
      <small>${active?'阵容 '+handles[active.slot]:'当前搭配尚未保存'}</small></div>
      <div class="kb-tabs" role="group" aria-label="选择阵容">${tabs}</div>
      ${sheet(current,entry)}
      <div class="kb-status" aria-live="polite">${banner||(!entry?'保存出战两人、第四张技能和整套战术。等级与护盾随角色成长。':
        entry.active?'调整上阵伙伴或牌组后，可以在这里更新。':'切换只影响远征配置，巡夜、牌会和守港中的对局保持原样。')}</div>
      <footer>${entry?.active?'':side('exit',icon('back',16)+' 返回地图')}<div>${action}</div></footer>`,'booklet')
    if(focus)p.jump(focus,false)
  }
  function confirm(kind:NonNullable<Decision>,row:Page){
    decision=kind
    const swap=kind==='load',clear=kind==='clear'
    const empty=F.list(st).find(r=>!r.config)
    const label=clear?'清空阵容 '+handles[slot]+'？':swap?'保存当前搭配吗？':'覆盖阵容 '+handles[slot]+'？'
    const line=clear?'只会移除这一份记录。正在使用的阵容和持有的牌都会保留。':
      swap?(empty?'当前搭配还未保存，可以先存入空位 '+handles[empty.slot]+'。':'四个位置都已占用，当前搭配还未保存。直接切换后仍可手动配回。'):
      '之前保存的阵容会被当前搭配替换。'
    const current=summary(st.campaign),chosen=summary(row.config)
    const description=clear?chosen:[swap?current:chosen,swap?chosen:current]
      .map(name=>'<span>'+name+'</span>').join('<i>'+icon('next',17)+'</i>')
    p.body(label,`<div class="kb-question">${kitArt(slot,true)}<h3>${description}</h3><p>${line}</p>
       <div class="ft-choices">${side('cancel','取消')}
       ${swap&&empty?side('ok','直接切换')+primary('keep','先存入再切换'):primary('ok',clear?'确认清空':swap?'直接切换':'确认覆盖')}</div></div>`,'note')
    p.jump('cancel',true)
  }
  function inspect(entry:Page|null){
    showing=true
    p.body('完整牌组',`<div class="kb-full"><small>${entry?'阵容 '+handles[slot]:'当前搭配'}　·　${summary(entry?.config||st.campaign)}</small>
      ${p.inspect(entry?.cards||p.now())}
      <div class="ft-choices">${primary('cancel',icon('back',16)+' 返回阵容册')}</div></div>`,'wide')
  }
  function commit(changed:boolean,notice:string){
    if(!changed){
      p.warn('该配置已变化，请重新查看。')
      return draw()
    }
    p.commit()
    draw(notice,String(slot))
  }
  function switchTeam(keep:boolean){
    const old=st.formations
    const empty=keep&&F.list(st).find(r=>!r.config)
    if(keep&&(!empty||!F.store(st,empty.slot)))return draw()
    const changed=F.load(st,slot)
    if(!changed&&keep){
      if(old)st.formations=old
      else delete st.formations
    }
    commit(changed,(empty?'已保存到 '+handles[empty.slot]+'，':'')+'已切换到阵容 '+handles[slot]+'。')
  }
  function open(){
    if(skip())return
    const rows=F.list(st)
    slot=(rows.find(r=>r.active)||rows.find(r=>!r.config))?.slot||1
    showing=false
    decision=null
    draw()
  }
  function action(cmd:string){
    if(skip())return
    const entry=F.preview(st,slot)
    if(decision||showing){
      const kind=decision
      decision=null
      showing=false
      if(cmd==='cancel'||!entry||!kind)return draw('',''+slot)
      if(cmd==='keep'&&kind==='load')return switchTeam(true)
      if(cmd!=='ok')return draw()
      if(kind==='clear')return commit(F.clear(st,slot),'已清空阵容 '+handles[slot]+'。')
      if(kind==='replace')return commit(F.store(st,slot,true),'已更新阵容 '+handles[slot]+'。')
      return switchTeam(false)
    }
    if(/^[1-4]$/.test(cmd)){slot=Number(cmd);return draw('',''+slot)}
    if(cmd==='exit')return p.exit()
    if(cmd==='inspect')return inspect(entry)
    if(!entry){
      if(cmd==='save')commit(F.store(st,slot),'已存入阵容 '+handles[slot]+'。')
      return
    }
    if(cmd==='remove')return confirm('clear',entry)
    if(entry.active)return
    if(cmd==='write')return confirm('replace',entry)
    if(cmd==='apply'){
      if(F.list(st).some(r=>r.active))return switchTeam(false)
      return confirm('load',entry)
    }
  }
  return {open,action}
}

