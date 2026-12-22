/** Shared-pool table presentation. Only face-up cards enter the component. */
import type { Card } from './contracts'
import type { Table } from './draft'
import type { DuelPort } from './duels'

export function auction(p:DuelPort) {
  const {game:g,button:btn,name,icon,element:el,colors}=p
  const art=(c:Card)=>p.engraving(c as Card&{desc:string})
  const rate=(c:Card)=>p.stats(c as Card&{desc:string})
  const desc=(c:Card)=>(c as Card&{desc:string}).desc
  const strong=(a:Card,b:Card)=>g.strong[a.element].includes(b.element)
  const beats=(c:Card,list:readonly Card[])=>list.filter(x=>strong(c,x)).length
  const lost=(c:Card,list:readonly Card[])=>list.filter(x=>strong(x,c)).length
  const ink=(c:Card)=>'style="--ink:'+colors[c.element]+'"'
  const flag=()=>'<img src="'+p.asset('initiative.webp')+'" alt="">'
  const chip=(c:Card)=>`<span class="au-chip" ${ink(c)}>${art(c)}<b>${c.name}</b></span>`
  function ledger(t:Table) {
    const lines=t.history.map((h,i)=>`<div>
      <small>${i+1}</small><div>${chip(h.own)}${h.first?flag():''}</div>
      <div>${chip(h.foe)}${h.first?'':flag()}</div>${chip(h.out)}</div>`).join('')
    return lines?`<section class="au-ledger"><header>
      <small>轮</small><b>我方</b><b>对方</b><b>弃置</b></header>${lines}</section>`:
      '<p>还没有完成的轮次。选好后点「取走」，这一轮的去向就会记在这里。</p>'
  }
  function row(t:Table, ids:number[], mine:boolean) {
    const cards=mine?t.player:t.enemy
    const lead=!t.selection && t.first===mine
    const title=mine?'我方':'对方'
    const taken=Array.from({length:4},(_,i)=>{
      const c=cards[i+10]
      return c?chip(c):'<i>◇</i>'
    }).join('')
    const labels=ids.map(n=>name(n)).join('、')
    const players=ids.map(n=>`<span>${p.portrait(n)}${el(g.heroes[n]!.element,name(n),16)}</span>`).join('')
    return btn(mine?'duelhand':'duelfoe',`<strong>${title}</strong><span class="au-heroes">${players}</span>
      <span class="au-rack">${taken}</span><small>${cards.length} 张 ${icon('next',15)}</small>`,
      'au-side'+(lead?' au-lead':'')+(mine?' au-us':''),
      `aria-label="查看${title}牌组，${labels}，${cards.length} 张${lead?'，本轮先选':''}"`)
  }
  function tile(c:Card,i:number,t:Table,selected:number) {
    const owned=i===t.taken
    const target=owned?t.player:t.enemy
    const forward=beats(c,target),backward=lost(c,target)
    const value=rate(c)
    const status=owned?'对方已取':i===selected?'已选':''
    const title=owned?'对方已取，针对我方':'对照对方牌库'
    const attr=`${ink(c)} aria-label="${c.name}，${c.element}，${value}，${desc(c)}，${title}，克制 ${forward} 张，被克 ${backward} 张" aria-pressed="${i===selected}"${owned?' disabled':' aria-keyshortcuts="'+(i+1)+'"'}`
    return btn('auctionpin-'+i,`${owned?'':'<kbd class="au-key" aria-hidden="true">'+(i+1)+'</kbd>'}<span class="au-medal">${art(c)}</span>
      <span class="au-val"><b>${el(c.element,c.element,17)}${c.name}</b>
      <strong>${value}</strong><span>${desc(c)}</span></span>
      <span class="au-edge"><span>克制 <b>${forward}</b></span><span>被克 <b>${backward}</b></span></span>
      ${status?' <span class="au-tag">'+(owned?'':icon('check',13))+status+'</span>':''}`,
      'au-card'+(owned?' au-taken':''),attr)
  }
  function advice(t:Table,n:number,rival:string) {
    const c=t.offer[n],previous=t.history.at(-1)
    if(t.selection)return '双方各 14 张。选牌已保存，开战后每局可换 1 张。'
    if(!c&&previous)return `上轮我方取 <b>${previous.own.name}</b>，${rival}取 <b>${previous.foe.name}</b>，弃 <b>${previous.out.name}</b>`
    if(!c)return t.first?'你先取一张，她从余下两张里选。最后一张弃置。':'她已取一张。点牌查看克制，再确认取走。'
    const danger=t.first?beats(c,t.player):0
    const reasons=g.strong[c.element].map(e=>{
      const count=t.enemy.filter(x=>x.element===e).length
      return count?e+' '+count:''
    }).filter(Boolean)
    const tail=danger?'留给她可克我方 '+danger+' 张':lost(c,t.enemy)?'对方有 '+lost(c,t.enemy)+' 张克它':'目前对方没有克制牌'
    return `<b>${c.name}</b>　${reasons.length?'克 '+reasons.join('、'):'未克制对方牌'} · ${tail}`
  }
  function render(t:Table,us:number[],foes:number[],n:number,deal:boolean) {
    const rival=name(foes[0]!)
    const complete=!!t.selection
    const hand=complete?ledger(t):`<section class="au-line">${t.offer.map((c,i)=>tile(c,i,t,n)).join('')}</section>`
    const message=complete?'四轮已定':t.first?'我方先选':rival+'先取了'+t.offer[t.taken]!.name
    const confirm=complete?btn('auctionstart','开战 · '+rival+icon('next',17),'ft-action ft-gold'):
      btn('auctiontake-'+t.round,n<0?'选择一张战术牌':'取走 · '+t.offer[n]!.name+' '+icon('next',18),'ft-action ft-gold',n<0?'disabled':'')
    const steps=[1,2,3,4].map(i=>'<i class="'+(i<=t.history.length?'au-done':i===t.round?'au-now':'')+'"></i>').join('')
    return `<div class="auction${complete?' au-full':''}${deal?' au-deal':''}" role="region" aria-label="争牌选牌">
      ${row(t,foes,false)}
      <div class="au-caption">${flag()}<small>第 ${t.round} 轮</small><span>${steps}</span>
        <h1 aria-live="polite">${message}</h1></div>
      ${hand}${row(t,us,true)}
      <div class="au-control"><p role="status">${advice(t,n,rival)}</p>${confirm}</div>
    </div>`
  }
  function history(t:Table) {
    p.pop('争牌记录',`<p>羽徽标出当轮先手。已取的牌会加入各自的牌组，弃牌双方都拿不到。</p>${ledger(t)}
      <p>${t.selection?'双方牌组已齐。每人起手 6 张，手牌不公开。':'克制与被克按对面的已知牌组统计。对方已取的牌，按我方牌组统计。'}</p>
      <h3>克制的一方攻击 +3</h3>${p.matchups()}`,'wide')
  }
  return {render,history}
}

