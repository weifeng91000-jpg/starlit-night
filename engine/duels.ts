/** The mirror room keeps its own two seats. Only the ledger commits progress.
 * The view knows team members and the card list, never a private pile order. */
import type { Card, Command, Element } from './contracts'
import type { createLeague, Duel, Prize } from './league'
import type { createRival, Tier } from './rival'
import type { Mix } from './weave'
import { atelier } from './atelier'
import { auction } from './auction'
import type { Table } from './draft'
type League=ReturnType<typeof createLeague>
type Rival=ReturnType<typeof createRival>
type Captain=ReturnType<Rival['list']>[number]
type Draft=Parameters<Rival['open']>[0]['campaign']
type Save=Parameters<League['begin']>[0]
type Editor=Parameters<typeof atelier.begin>
type Move=Editor[3]['cards'][number]
interface Skill {
  selected:string
  options:{id:string;card:Move;unlocked:boolean;requirement:string}[]
}
export interface DuelPort extends EditorPort {
  state:Save
  book:League
  game:Editor[0]&{
    rival:Rival
    heroes:Record<number,{element:Element}>
    equipDeck:(d:Draft,id:string,mix?:Mix)=>boolean
    equip:(local:Save,id:number,key:string)=>boolean
    tactics:(local:Save,id:number)=>Skill|null
  }
  img:(id:number)=>string
  name:(id:number)=>string
  deck:(s:Draft)=>string
  focus:(id:number)=>string
  mark:(id:string,n:number)=>string
  element:(id:Element,text:string,n:number)=>string
  portrait:(id:number)=>string
  list:(cards:readonly Card[])=>string
  pledge:(num:number)=>string
  matchups:()=>string
  stars:()=>string
  asset:(file:string)=>string
  open:(body:string,hasReplay:boolean,choosing?:boolean,focus?:string)=>void
  play:(b:Duel['battle'])=>void
  report:(b:Duel['battle'])=>void
  pop:(title:string,body:string,style?:string)=>void
  map:()=>void
  save:()=>void
  sound:(key:string)=>void
  error:(text:string)=>void
}
type EditorPort=Editor[4]
const stance = [
  '',
  '我数到三。猜猜，弦会在哪一声松开？',
  '上次你输给我的那一拍，想好怎么接了吗？',
  '赌一串团子。赢了的话，喂我吃。',
  '别急着扑灭第一簇火。我还留了一颗星。',
  '我一合扇，你就得猜下一枝花落在哪儿。',
  '你要是看出了破绽，告诉我是哪一面镜子。',
  '握紧手里的牌。我只等你露出一次空门。',
  '我答应你，今晚绝不会在最后一拍让步。'
]
const label=(tier:Tier)=>tier==='spar'?'切磋':tier==='draft'?'争牌':'冠军'
const pressed=(flag:boolean)=>'aria-pressed="'+flag+'"'
const copy=(s:Draft):Draft=>({team:[...s.team],deck:s.deck,cleared:s.cleared,
  ...(s.mix?{mix:[...s.mix] as Mix}:{}),...(s.tactics?{tactics:{...s.tactics}}:{})})
export function duels(p:DuelPort) {
  const {state:st,book:L,game:G,name,button:btn,pop,icon,mark}=p
  const R=G.rival
  const market=auction(p)
  let pin=-1
  let run:Duel|null=null, receipt:Prize|null=null, draft=copy(st.campaign)
  let captain=st.duels?.last?.captain??1, tier:Tier=st.duels?.last?.tier??'spar'
  let editor:ReturnType<typeof atelier.begin>=null, seat=0, inside=false
  const foe=()=>R.list(tier)[captain-1]!
  const active=()=>st.duels?.active||st.duels?.picking
  const table=()=>{
    const ticket=run?.ticket??active()
    return tier==='draft'&&ticket?R.table(st,ticket)?.table:null
  }
  const done=(id:number,kind=tier)=>!!st.duels?.[kind]?.includes(id)
  const eligible=()=>L.eligible(st,captain,tier)
  function counter(c:Captain) {
    if(c.tier!=='crown')return c.tip
    if(c.captain===1)return '护住第一拍，防夜莺追击。试试璃歌、绯雪配逐猎。'
    if(c.captain===8)return '用火压制风和光。缺火牌时，试试璃歌、绯雪配逐猎。'
    if(c.captain===7)return '风克水、火克风。试试绯雪、焰姬配折光，别让夜莺追击。'
    return c.tip
  }
  const originals=(d:Draft)=>d.team.flatMap(id=>G.heroCards(id,{team:d.team,deck:'dawn',cleared:d.cleared}))
  const mine=()=>tier==='draft'?(table()?.player??originals(draft)):
    draft.team.flatMap(id=>G.heroCards(id,draft)).concat(G.deckCards(draft.deck,draft))
  const ally=(id:number)=>p.portrait(id)+'<b>'+name(id)+'</b>'
  const team=(ids:number[])=>ids.map(ally).join('')
  const tallies=(kind:Tier)=>label(kind)+' <b>'+(st.duels?.[kind]?.length||0)+' / '+L.total+'</b>'
  const gild=(q:Captain)=>p.colors[q.element]
  const goal=()=>tier==='crown'?'首胜　契约信 × 2 · 签绘回信':tier==='draft'?'首胜　契约信 × 1 · 各得 30 经验':'首胜　契约信 × 1'
  const gear=(c:Captain)=>`<div class="ml-pair">${team(c.team)}<small>${tier==='draft'?'同池争牌':p.deck(c)}</small></div>`
  function details() {
    const s=foe(), q=table(), cards=q?.enemy??s.cards
    pop(s.title+' · '+label(tier),`<div class="ml-details" style="--mc:${gild(s)}">
      ${gear(s)}<p>${s.tip}</p><p>${s.rule}</p></div>
      ${q?btn('auctionhistory','本场争牌记录 '+icon('next',15),'ml-link'):''}
      <h3>对方牌组 · ${cards.length} 张</h3>${p.list(cards)}`,'wide')
  }
  function rules(){
    pop('星港牌会',`<h3>和伙伴打两胜制</h3>
    <p>每局最多四拍，生命归零立刻结算。拍数用尽比剩余生命，再比护盾。切磋和冠军桌均可自选配装。${R.rule}</p>
    <p>每局可换一张牌。可以让局，留下好牌搏下一局。换局最多补三张，手牌上限六张。</p>
    <h3>争牌桌 · 切磋取胜后开放</h3>
    <p>${R.draftRule}从全部 28 张战术里随机取出 12 张，每轮翻开三张。金羽徽标记先手，先手挑一张，后手挑一张，弃掉最后一张。选满四轮再开战。</p>
    <p>牌面标注它能克制对方几张，会被对方几张克制。她先挑走的牌以我方为对照。双方都只能看到当轮和过往亮牌，开战后也只公开出招。结算时可以同池重选，战斗重新洗牌。</p>
    <h3>冠军桌 · 通关 2-5</h3>
    <p>赢过切磋的对手会带着新搭档和混合战术应战。冠军会预判下一拍。你可以看交锋预览和对手打法，不能请她替你选牌。</p>
    <p>每位伙伴的切磋、争牌首胜各给 1 封契约信，冠军首胜给 2 封。打赢冠军桌可读她的签绘回信，未结识的伙伴要先召唤。再次打赢时两位出战伙伴各得 12 经验。</p>
    <h3>换阵只在这里生效</h3><p>暂离会保存双方牌局。离开牌会后，尚未开局的换阵不保留。</p>
    <h3>克制加 3 攻，换元素触发连携</h3>${p.matchups()}<h3>星能强化</h3>${p.stars()}`)
  }
  function tile(c:Captain) {
    const id=c.captain, won=done(id)
    return btn('duelpick-'+id,`<img src="${p.img(id)}" alt="" style="${p.focus(id)}">
      <span>${p.element(c.element,'',16)}${c.name}</span>
      ${won?'<em>'+mark('crown',17)+'</em>':''}`,'ml-member',
      `style="--mc:${gild(c)}" aria-label="${c.name}，${c.style}${won?'，已取胜':''}" ${pressed(id===captain)} ${active()?'disabled':''}`)
  }
  function hall(){
    if(st.campaign.cleared<L.unlock)return
    // The map may have changed seats or beaten the 1-5 gate after mounting.
    if(!inside)draft=copy(st.campaign)
    inside=true
    run=null
    editor=null
    receipt=null
    const pending=active()
    if(pending){
      tier=pending.tier
      captain=pending.captain
      draft=copy(pending)
    }
    const s=foe(),d=st.duels,won=done(captain)
    const picking=st.duels?.picking
    const target=eligible()?'':tier==='crown'&&st.campaign.cleared<L.elite?'通关 2-5 开放冠军桌':'先在切磋中击败'+s.name
    const tabs=(['spar','draft','crown'] as const).map(k=>btn('dueltier-'+k,
      (k==='spar'?icon('cards',18):k==='draft'?icon('arrows',18):mark('crown',19))+tallies(k),'ml-tab',pressed(tier===k)+(pending?' disabled':''))).join('')
    const play=btn('duelgo',pending?picking?'继续争牌':'继续牌局':target||(tier==='draft'?'开始争牌':(won?'再次挑战':'迎战')+' · '+s.name),
      'ft-action ft-gold',target?'disabled':'')
    const reward=picking?'已选 '+(picking.picks!.length/2)+' / 4 轮 · 进度已保存':pending?'对局已保存':won?'已取首胜 · 再胜各得 12 经验':goal()
    p.open(`<div class="ml-hall" role="region" aria-label="星港牌会">
      <section class="ml-seats">
        <nav>${tabs}<small>${d?.played?'共 '+d.played+' 场　胜 '+d.wins+' 场':'选择对手'}</small></nav>
        <div class="ml-cast">${R.list(tier).map(tile).join('')}</div>
      </section>
      <section class="ml-table" style="--mc:${gild(s)}">
        <div class="ml-challenge">
          <div class="ml-cap">${p.element(s.element,s.style,19)}<h1>${s.title}</h1></div>
          <p class="ml-talk">「${tier==='draft'?'我和你轮流先挑，剩下那张就归海风。':stance[captain]}」</p>
          ${gear(s)}
      <div class="ml-tell"><p>${counter(s)}</p>${btn('duelfoe','看对方牌组 '+icon('next',16),'ml-link')}</div>
        </div>
        <div class="ml-kit">
          <div class="ml-sides"><b>我方 · ${tier==='draft'?'原技＋四轮争牌':p.deck(draft)}</b>
            ${btn('duelhand',icon('cards',16)+' 牌库','ml-link')}</div>
          <div class="ml-pair">${team(draft.team)}${pending?
            btn('duelgive','放弃牌局','ml-link'):btn('duelchange',icon('arrows',15)+' 换阵','ml-link')}</div>
        </div>
        <div class="ml-ready"><small>${reward}</small>${play}</div>
      </section>
    </div>`,!!d?.last)
  }

// Edit a working copy so dismissing a dialog cannot silently change the team.
  let working=copy(draft)
  function edit(){
    if(active())return
    const id=working.team[seat]!
    const seats=working.team.map((n,i)=>btn('duelslot-'+i,ally(n),'ft-slot',
      pressed(i===seat)+' aria-label="第 '+(i+1)+' 位，'+name(n)+'，选择更换"')).join('')
    const pool=st.pool.owned.map(n=>btn('dueljoin-'+n,p.element(G.heroes[n]!.element,name(n),16),
      'ml-choice',pressed(n===id)+(n===working.team[1-seat]?' disabled':''))).join('')
    const tech=G.tactics({...st,campaign:working},id)
    const skills=tech?`<h3>${name(id)} · 专属技</h3><div class="ml-options">${tech.options.map(x=>
      btn('duelskill-'+x.id,(x.unlocked?'':icon('lock',14))+x.card.name,'ml-choice',
      pressed(tech.selected===x.id)+(x.unlocked?'':' disabled'))).join('')}</div>
      <p>${tech.options.filter(x=>x.id===tech.selected).map(x=>p.stats(x.card)+'　'+x.card.desc).join('')}</p>
      ${tech.options.filter(x=>!x.unlocked).map(x=>'<small>'+x.card.name+' · '+x.requirement+'</small>').join('')}`:''
    const kits=G.decks.filter(d=>d.unlock<=st.campaign.cleared)
      .map(d=>btn('duelkit-'+d.id,d.name,'ml-choice',pressed(d.id===working.deck&&!working.mix))).join('')
    const mix=st.campaign.cleared>=G.weave.unlock?
      btn('duelbuild',icon('cards',15)+(working.mix?p.deck(working):'自组战术'),'ml-choice',pressed(!!working.mix)):''
    pop('牌会换阵',`<div class="ml-adjust">
      <div class="ft-slots">${seats}${btn('duelreset','沿用远征','ml-link')}</div>
      <div class="ml-options">${pool}</div>
      ${tier==='draft'?'<p>'+R.draftRule+'</p><h3>角色原技</h3>'+p.list(originals(working)):skills+`
      <h3>战术牌 · ${p.deck(working)}</h3><div class="ml-options">${kits}${mix}</div>
      ${p.list(G.deckCards(working.deck,working))}`}
      <footer><small>不影响远征与巡夜</small>${btn('dueldress','确定换阵','ft-action ft-gold')}</footer>
    </div>`,'wide')
  }
  function preview(action?:string){
    if(!editor||active())return
    if(action)editor.select(action)
    pop('自组战术',editor.render(),'atelier')
  }
  function mix(){
    if(active())return
    const s=foe()
    editor=atelier.begin(G,working,working.deck,{name:s.title,cards:[...s.cards] as Move[]},
      {...p,button:(a,t,c,r)=>btn('duel'+a,t,c,r)})
    preview()
  }
  function map(){
    run=null
    receipt=null
    inside=false
    p.map()
  }
  const random=()=>Math.floor(Math.random()*4294967296)
  function choosing(t:Table,selected=-1) {
    pin=selected
    p.open(market.render(t,draft.team,foe().team,pin,pin===-1),false,true,
      pin!==-1?'auctionpin-'+pin:t.selection?'auctionstart':'auctionpin-'+(t.taken===0?1:0))
  }
  function sit(pool?:number){
    if(tier!=='draft'||!eligible()||st.duels?.active)return
    const resume=!!st.duels?.picking
    const q=resume?L.current(st):L.seat(st,captain,draft.team,random(),pool??random())
    if(!q)return p.error('暂时无法开桌，请检查阵容')
    run=null
    receipt=null
    if(!resume)p.save()
    choosing(q)
  }
  function take(key:string) {
    if(pin===-1)return
    const t=L.select(st,+key,pin)
    if(!t)return
    p.save()
    p.sound(t.selection?'draftLock':'draftPick')
    choosing(t)
  }
  function play(b:Duel|null){
    if(!b)return p.error('请检查牌会阵容和牌组')
    run=b
    receipt=null
    draft=copy(run.ticket)
    p.save()
    p.play(run.battle)
  }
  function begin(){
    if(!eligible()||run?.battle.phase==='play')return
    if(tier==='draft'&&!st.duels?.active)return sit()
    play(active()?L.resume(st):L.begin(st,captain,tier,random(),draft))
  }
  function pause(){
    if(!run)return
    pop('暂停牌局',`<h3>${label(tier)} · ${foe().title}</h3>
      <p>手牌与进度已保留，随时可从星港牌会回来。</p>
      <div class="ft-choices">${btn('duelhall','暂离','ft-action')+btn('duelgive','放弃牌局','ft-action')+
      btn('close','继续对战','ft-action ft-gold')}</div>`)
  }
  function give(){
    if(!active())return
    pop('放弃牌局',`<p>结束和${name(captain)}的本场对局，不计胜负，也不会发放奖励。远征与巡夜不受影响。</p>
      <div class="ft-choices">${btn('duelabort','确定放弃','ft-action')+btn('close','取消','ft-action ft-gold')}</div>`)
  }
  function record(){
    if(run&&!receipt)receipt=L.record(st,run)
  }
  function result(){
    const s=foe(), won=!!receipt?.win
    const first=!!receipt?.first
    const unlock=first&&tier==='crown'
    const note=unlock?(st.pool.owned.includes(captain)?'已获'+s.name+'签绘，可在伙伴图鉴放大卡面读回信。':
      '已获'+s.name+'签绘，召唤她后可在伙伴图鉴读回信。'):first&&tier==='spar'?
        st.campaign.cleared<L.elite?'已开放与'+s.name+'争牌。通关 2-5 后还可挑战她的冠军牌组。':'解锁争牌与冠军桌 · '+R.list('crown')[captain-1]!.title:''
    const body=won?`<div class="ft-awards">${receipt?.tickets?'<b>'+p.pledge(receipt.tickets)+'</b>':''}
      <b>${draft.team.map(name).join('、')}　各 +${receipt!.xp} 经验${first?' · 好感 +1':''}</b></div>
      ${note?'<p>'+note+'</p>':''}`:`<div class="ft-advice">${counter(s)}</div>`
    const higher=won&&tier==='spar'&&L.eligible(st,captain,'crown')&&!done(captain,'crown')
    const next=won&&R.list(tier).find(c=>!done(c.captain)&&L.eligible(st,c.captain,tier))
    const unlockNext=won&&tier==='crown'&&!next&&R.list('spar').find(c=>!done(c.captain,'spar'))
    const controls=btn('duelhall','返回牌会','ft-action')+
      (won&&st.pool.tickets?btn('summon','去召唤','ft-action'):'')+
      (first&&tier==='spar'?btn('dueltier-draft','试试争牌','ft-action'):'')+
      (tier==='draft'?btn('auctionagain','同池重选','ft-action'):'')+
      (higher?btn('dueltier-crown','挑战冠军桌','ft-action ft-gold'):
        next?btn('duelpick-'+next.captain,'下一位 · '+next.name,'ft-action ft-gold'):
          unlockNext?btn('duelspar-'+unlockNext.captain,'切磋 · '+unlockNext.name,'ft-action ft-gold'):
          btn('duelgo',tier==='draft'?'换池再战':'再战一次','ft-action ft-gold'))
    return {body,controls,heading:won?(tier==='crown'?'冠军加冕':tier==='draft'?'争牌得胜':'切磋得胜'):'惜败而归',first}
  }
  function key(e:{key:string;preventDefault:()=>void;target?:{closest?:(s:string)=>unknown}|null}){
    if(e.key==='Escape'){
      e.preventDefault()
      return hall()
    }
    const q=L.current(st)
    if(!q)return
    if(!q.selection && /^[1-3]$/.test(e.key)){
      const idx=+e.key-1
      if(q.offer[idx]&&q.taken!==idx){
        e.preventDefault()
        choosing(q,idx)
      }
      return
    }
    if(!q.selection && (e.key==='ArrowLeft'||e.key==='ArrowRight')){
      const slots=[0,1,2].filter(i=>q.offer[i]&&q.taken!==i)
      if(!slots.length)return
      e.preventDefault()
      const cur=slots.indexOf(pin)
      const next=e.key==='ArrowRight'?(cur+1)%slots.length:(cur<=0?slots.length-1:cur-1)
      choosing(q,slots[next]!)
      return
    }
    if(e.key==='Enter' && !e.target?.closest?.('button:focus-visible')){
      if(q.selection){
        e.preventDefault()
        play(L.enter(st))
      }else if(pin>=0){
        e.preventDefault()
        take(String(q.round))
      }
    }
  }
  return {
    hall,map,details,pause,rules,result,record,key,
    battle:()=>run?.battle,
    issue:(request:Command)=>run?R.act(run,request):[],
    commands:{
      duelhall:hall,duelmap:map,duelrules:rules,duelfoe:details,duelgo:begin,duelgive:give,
      auctionpin:(id:string)=>{
        const q=L.current(st)
        if(q?.offer[+id]&&q.taken!==+id)choosing(q,+id)
      },
      auctiontake:take,
      auctionstart:()=>{if(L.current(st)?.selection)play(L.enter(st))},
      auctionagain:()=>{if(run?.battle.phase==='done'&&run.ticket.pool!==undefined)sit(run.ticket.pool)},
      auctionhistory:()=>{const q=table();if(q)market.history(q)},
      duelabort:()=>{if(L.abort(st)){p.save();hall()}},
      duelpick:(id:string)=>{if(!active()&&R.list(tier)[+id-1]){captain=+id;hall()}},
      duelspar:(id:string)=>{if(!active()&&L.eligible(st,+id,'spar')){tier='spar';captain=+id;hall()}},
      dueltier:(key:string)=>{if(!active()&&(key==='spar'||key==='draft'||key==='crown')){tier=key;hall()}},
      duelhand:()=>pop('我方牌库',`<h3>${draft.team.map(name).join(' · ')}　${tier==='draft'?'争牌':p.deck(draft)}</h3>
        <p>${foe().rule}</p>${p.list(mine())}`,'wide'),
      duelchange:()=>{working=copy(draft);working.cleared=st.campaign.cleared;seat=0;edit()},
      duelslot:(i:string)=>{if(i==='0'||i==='1'){seat=+i;edit()}},
      dueljoin:(n:string)=>{if(st.pool.owned.includes(+n)&&!working.team.includes(+n)){working.team[seat]=+n;edit()}},
      duelskill:(key:string)=>{if(G.equip({...st,campaign:working},working.team[seat]!,key))edit()},
      duelkit:(id:string)=>{if(G.equipDeck(working,id))edit()},
      duelbuild:mix,duelmix:preview,duelbackmix:edit,
      duelwearmix:()=>{const m=editor?.snapshot();if(editor&&m&&G.equipDeck(working,editor.deck(),m))edit()},
      duelreset:()=>{working=copy(st.campaign);edit()},
      dueldress:()=>{if(!active()){draft=copy(working);p.sound('magic');hall()}},
      duellog:()=>{const t=st.duels?.last;const old=t&&R.restore(st,t);if(old)p.report(old.battle)}
    }
  }
}

