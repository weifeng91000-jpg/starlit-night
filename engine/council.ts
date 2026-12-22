/** A short deck consultation. Its only inputs are face-up cards, the player's
 * collection, level bonuses and (optionally) the last public combat report. */
import type { Card, Element, Opponent } from './contracts'
import type { Frame, Reading, After } from './trace'
import type { Mix } from './weave'
import { HEALTH } from './round'
import { atelier } from './atelier'
import { teamDuet } from './duet'

type Move = Card & { pierce?: boolean; reflect?: number; charge?: number }
type Loadout = { team: number[]; deck: string; mix?: Mix; duet?: number }
type Config = Loadout & {
  cleared: number; reserve?: number; relic?: number
  tactics?: Record<number, string>; battle?: unknown
}
type Foe = Opponent & { master?: boolean; cards: Move[] }
type Exchange = { player: After; enemy: After; winner: string|null }
interface Game {
  decks: { id:string; name:string; unlock:number }[]
  heroes: Record<number, { name:string }>
  heroCards: (id:number, config:Config)=>Move[]
  deckCards: (id:string, config:Config)=>Move[]
  equipDeck: (config:Config, id:string, mix?:Mix)=>boolean
  strong: Record<Element, Element[]>
  bonus: (team:number[], level:(id:number)=>number)=>number
  rehearse: (frame:Frame, index:number, boost?:boolean)=>Exchange|null
}

function outfit(p:Loadout):Loadout {
  return { team:[...p.team], deck:p.deck, ...(p.mix?{mix:[...p.mix]}:{}), ...(p.duet?{duet:p.duet}:{}) }
}
function same(a:Loadout,b:Loadout) {
  return a.team.join()===b.team.join() && a.deck===b.deck && a.mix?.join()===b.mix?.join() && a.duet===b.duet
}
function frame(s:Foe, intent:Card, turn=1, shield=0):Frame {
  const side=():Reading=>({hp:HEALTH,maxHp:HEALTH,charge:0,last:'',shield:0,
    ...(s.id>=4?{energy:0}:{})})
  return {stageId:s.id, ...(s.master?{master:true}:{}), intent,
    player:{...side(),shield},enemy:side(),round:1,turn,hand:[],index:0,boost:false}
}
const margin=(r:Exchange)=>r.player.hp-r.enemy.hp
const value=(s:After)=>s.hp+.62*s.shield+.84*s.charge
const asc=(a:number,b:number)=>a-b

// Rank legal pairs against the full published enemy recipe, never a future
// draw. Probe four separate beats and every preceding element. A case is
// just an estimate of coverage, not a predicted hand or match outcome.
function probes(g:Game, s:Foe, intent:Move, colors:Element[], enemyColors:Element[], moves:Set<Move>) {
  const probes=new Map<Move,number[]>()
  const tests=colors.map((last,k)=>[1,2,3,4].map(turn=>{
    const f=frame(s,intent,turn)
    if (turn!==1) {
      f.player.hp=f.enemy.hp=turn===2?19:turn===3?15:11
      f.player.shield=f.enemy.shield=2
      f.player.last=last
      f.enemy.last=enemyColors[(turn-2+k)%enemyColors.length]!
      f.player.charge=turn===2?0:2
      f.enemy.charge=2
      if(turn>=3 && f.player.energy!==undefined)f.player.energy=f.enemy.energy=3
    }
    return f
  }))
  for(const card of moves) {
    const weights=tests.map(batch=>{
      let score=0
      for(const f of batch) {
        f.hand[0]=card
        const r=g.rehearse(f,0,f.player.energy===3)!
        const net=value(r.player)-value(r.enemy)
        score+=f.turn===4?.9*margin(r)+.1*net:net
        if(r.winner)score+=r.winner==='player'?2:-2
      }
      return score/4
    })
    probes.set(card,weights)
  }
  return probes
}

type Plan={
  set: Loadout; cards: Move[]; shield:number
  threats: {intent: Move; score:number}[]; rating:number
}
function plans(g:Game,p:Config,available:number[],s:Foe,level:(id:number)=>number) {
  const people=available.filter(id=>id!==p.reserve)
  const hands=new Map(people.map(id=>[id,g.heroCards(id,p)]))
  const sets=g.decks.filter(d=>d.unlock<=p.cleared).map(d=>{
    const config={...p,deck:d.id}
    delete config.mix
    return {set:outfit(config),cards:g.deckCards(d.id,config)}
  })
  if(p.mix)sets.push({set:outfit(p),cards:g.deckCards(p.deck,p)})
  const fallback=sets.map(d=>{
    if(!p.duet)return d.cards
    const config={...p,...d.set}
    delete config.duet
    if(!d.set.mix)delete config.mix
    return g.deckCards(d.set.deck,config)
  })
  const moves=new Set([...hands.values(),...sets.map(d=>d.cards),...fallback].flat())
  const colors=Object.keys(g.strong) as Element[]
  const enemies=[...new Map(s.cards.map(c=>[c.id,c])).values()]
  const enemyColors=[...new Set(enemies.map(c=>c.element))]
  const table=enemies.map(intent=>({intent,copies:s.cards.filter(c=>c.id===intent.id).length,
    scores:probes(g,s,intent,colors,enemyColors,moves)}))
  const offers:Plan[]=[]
  for(const [i,a] of people.entries())for(const b of people.slice(i+1)) {
    const team=(p.team[0]===b||p.team[1]===a)?[b,a]:[a,b]
    const shield=g.bonus(team,level)
    for(const [i,d] of sets.entries()) {
      const set={...d.set,team}
      if(set.duet!==teamDuet(team))delete set.duet
      const cards=[...hands.get(a)!,...hands.get(b)!,...(set.duet?d.cards:fallback[i]!)]
      const counts=colors.map(e=>cards.filter(c=>c.element===e).length)
      let total=0
      const threats=table.map(({intent,copies,scores})=>{
        const all=cards.map(c=>{
          const values=scores.get(c)!
          // A unique skill cannot also be its own predecessor.
          return values.reduce((v,n,i)=>v+n*(counts[i]!-Number(colors[i]===c.element)),0)/(cards.length-1)
        }).sort(asc)
        // Favor options which are not dependent on drawing one perfect card.
        const band=all.slice(3,-1)
        let score=band.reduce((x,y)=>x+y,0)/band.length
        // A single probe misses repeated setups. If a second copy is likely
        // in the opening hand, compare the chance of opening two counters.
        if (!s.master && intent.charge) {
          const repeat=atelier.opening(s.cards.length,copies)
          if (repeat>.5) {
            const counters=cards.filter(c=>g.strong[c.element].includes(intent.element)).length
            score-=intent.charge*Math.max(0,repeat-atelier.opening(cards.length,counters))
          }
        }
        total+=score*copies
        return {intent,score}
      }).sort((x,y)=>x.score-y.score)
      // With an enemy free to choose the most difficult play, bias the
      // proposal toward the three hardest matchups, then the whole recipe.
      const worst=threats.slice(0,3)
      const floor=worst.reduce((v,x)=>v+x.score,0)/worst.length
      const rating=.75*floor+.25*total/s.cards.length+shieldStep*shield
      offers.push({set,shield,cards,threats,rating})
    }
  }
  return offers.sort((a,b)=>b.rating-a.rating)
}
// A change smaller than one point of entry shield rarely justifies a swap.
const shieldStep=.21
function coverage(g:Game,plan:Plan,target:Element) {
  const n=plan.cards.filter(c=>g.strong[c.element].includes(target)).length
  return {
    counter:n, odds:Math.round(100*atelier.opening(plan.cards.length,n)),
    pierce:plan.cards.filter(c=>c.pierce).length,
    heal:plan.cards.filter(c=>c.heal).length, shield:plan.shield,
  }
}
function example(g:Game,s:Foe,before:Plan,after:Plan,records:Frame[]) {
  const fresh=after.cards.filter(c=>!before.cards.some(b=>b.id===c.id))
  const picks=fresh.length?fresh:after.cards
  const show=records.filter(r=>r.stageId===s.id && !!r.master===!!s.master && !r.light)
  const actual=!!show.length
  if(!actual)for(const {intent} of before.threats)show.push(frame(s,intent,1,before.shield))
  const lines=show.flatMap((raw,i)=>{
    const f=actual?raw:{...raw,player:{...raw.player,shield:after.shield}}
    function move(q:Frame,c:Card,boost:boolean) {
      const r=g.rehearse({...q,hand:[c]},0,boost)!
      return {c,r,boost}
    }
    const original=actual?move(raw,raw.hand[raw.index]!,raw.boost):null
    const choices=picks.map(c=>move(f,c,raw.boost))
    // In an old position only consider the single beat. Keep the same
    // preceding move and energy expenditure as the actual play.
    const score=(r:Exchange)=>margin(r)+(r.winner?(r.winner==='player'?10:-10):.38*(value(r.player)-value(r.enemy)-margin(r)))
    const next=choices.sort((x,y)=>score(y.r)-score(x.r))[0]!
    if(original && score(next.r)<=score(original.r))return []
    const priority=original?score(next.r)-score(original.r)+.3*original.r.enemy.damage:
        score(next.r)-before.threats[i]!.score
    return [{original,next,frame:f,priority}]
  })
  return lines.sort((a,b)=>b.priority-a.priority)[0]??null
}
function consider(g:Game,p:Config,owned:number[],s:Foe,level:(id:number)=>number,records:Frame[]=[]) {
  if(p.battle || !s?.cards.length || s.id>p.cleared+(s.master?0:1))return null
  const {reserve,relic}=p
  const options=plans(g,p,owned,s,level)
  const selected=options.find(t=>same(t.set,p))
  if(!selected)return null
  const before=selected
  const base=outfit(before.set)
  const kits=[...new Map(options.map(({set})=>[set.mix?'custom':set.deck,set])).values()]
    .sort((a,b)=>Number(!!b.mix)-Number(!!a.mix)||
      g.decks.findIndex(d=>d.id===b.deck)-g.decks.findIndex(d=>d.id===a.deck))
  function select(lock:number,pin=-1) {
    const kit=kits[pin]
    const after=options.find(t=>(!kit||t.set.deck===kit.deck&&t.set.mix?.join()===kit.mix?.join())&&
      base.team.every((id,i)=>!(lock&(1<<i))||t.set.team.includes(id)))!
    const exchange=example(g,s,before,after,records)
    const enemy=exchange?.frame.intent||before.threats[0]!.intent
    return {
      before,after,exchange,enemy,kits,pin,unchanged:same(after.set,base),
      current:coverage(g,before,enemy.element),suggested:coverage(g,after,enemy.element),
    }
  }
  function apply(source:Loadout,target:Loadout) {
    // Undo cannot restore a removed duet over a newly equipped fourth slot.
    if(p.battle||p.reserve!==reserve||p.relic!==relic||!same(source,p)||!target.team.every(id=>owned.includes(id)&&p.reserve!==id)||
      !options.some(a=>same(a.set,target))||!g.equipDeck(p,target.deck,target.mix))return false
    p.team=[...target.team]
    if(target.duet)p.duet=target.duet
    else delete p.duet
    return true
  }
  return {select,apply}
}
export type Advice = ReturnType<NonNullable<ReturnType<typeof consider>>['select']>
export const council=Object.freeze({consider,preview,receipt})

interface ViewPort {
  name:(id:number)=>string
  portrait:(id:number)=>string
  deck:(set:Loadout)=>string
  icon:(id:string,size:number)=>string
  element:(e:Element,text:string,n:number)=>string
  button:(cmd:string,label:string,cls:string,attrs?:string)=>string
}
function label(set:Loadout,p:ViewPort) {
  return set.team.map(p.name).join(' · ')+'　'+p.deck(set)
}
function insight(a:Advice,p:ViewPort) {
  const x=a.exchange
  if(!x)return '<p class="cc-clue">这份战报中没有更有利的单牌替换。可在交锋记录里试算原来的手牌。</p>'
  const {frame:f,next:b,original:o}=x
  const title=o?'第 '+f.round+' 局 · 第 '+f.turn+' 拍':'首拍示例'
  const move=(item:typeof b,who:string)=>{
    const origin=item.c.hero?p.name(item.c.hero):'战术'
    return `<div class="cc-move"><small>${who} · ${origin}</small>
      <b>${p.element(item.c.element,'',17)}${item.boost?'✦ ':''}${item.c.name}</b>
      <span>伤敌 ${item.r.player.damage}　受伤 ${item.r.enemy.damage}</span></div>`
  }
  const enemy=`<div class="cc-move"><small>敌方意图</small><b>${p.element(f.intent.element,'',17)}${f.intent.name}</b>
    <span>攻 ${f.intent.attack}　盾 ${f.intent.shield}${f.intent.heal?'　疗 '+f.intent.heal:''}</span></div>`
  const r=b.r
  const bonus=r.player.tags.filter(t=>t.startsWith('克制') || t.startsWith('反伤') ||
      t.startsWith('破阵') || t.includes('穿盾') || t.includes('连携')||t.includes('直伤')).slice(0,2)
  const reason=(r.player.pierce&&!bonus.some(t=>t.includes('穿盾'))?['穿盾']:bonus)
  if(r.player.heal)reason.push('回血 '+r.player.heal)
  if(!reason.length && r.player.blocked)reason.push('挡下 '+r.player.blocked+' 伤害')
  if(!reason.length && r.player.charge)reason.push('下拍攻击 +'+r.player.charge)
  const score=(e:Exchange)=>e.player.hp+' 比 '+e.enemy.hp
  const effect=reason.slice(0,2).join('，')
  return `<section class="cc-exchange">
    <div class="cc-vs"><span>${title}</span>${o?'对手打出「'+f.intent.name+'」':'假设双方满血起手'}</div>
    <div class="cc-duel">${o?move(o,'原出牌'):enemy}${p.icon('next',16)}${move(b,o?'试换':'应对')}</div>
    <div class="cc-balance">${effect?'<b>'+effect+'</b>　':''}拍末生命　${o?score(o.r)+' → ':''}${score(r)}</div>
    <small>${o?'只试换这一拍，沿用原来的状态和强化。实际再战要重新抽牌。':'以敌方已知牌组举例。起手和敌人意图每场会变。'}</small>
  </section>`
}
function preview(a:Advice,lock:number,p:ViewPort,expanded=false) {
  const {button:btn}=p
  const pins=a.before.set.team.map((id,i)=>{
    const on=!!(lock&(1<<i))
    return btn('pinhero-'+i,p.icon(on?'lock':'team',15)+p.name(id),'cc-pin','aria-pressed="'+on+'" aria-label="保留'+p.name(id)+'"')
  }).join('')
  const team=a.after.set.team.map(id=>
    `<div class="cc-slot">${p.portrait(id)}<span><b>${p.name(id)}</b><small>${a.before.set.team.includes(id)?'留队':'换上'}</small></span></div>`).join('')
  type Key=keyof Advice['current']
  const change=(k:Key,unit='')=>{
    const from=a.current[k],to=a.suggested[k]
    return (from===to?'':'<small>'+from+unit+' → </small>')+'<b>'+to+unit+'</b>'
  }
  const stat=(tag:string,k:Key,unit='')=>`<div><span>${tag}</span>${change(k,unit)}</div>`
  const gear=p.deck(a.after.set)
  const swap=a.after.set.team.some(id=>!a.before.set.team.includes(id))
  const delta=a.after.rating-a.before.rating
  const marginal=!a.unchanged&&(swap||a.pin!==-1)&&delta<shieldStep
  const caution=delta<=-shieldStep?'这套牌应对强敌更吃力，建议保留原阵容。':'两套表现接近，可以保留熟悉的阵容。'
  const tag=gear===p.deck(a.before.set)?'沿用牌组':'更换牌组'
  const choose=btn('pickkit',p.icon('cards',32)+`<span><b>${gear}</b><small>${a.pin!==-1?'锁定牌组':tag} ${p.icon('next',12)}</small></span>`,
    'cc-slot cc-choose','aria-expanded="'+expanded+'" aria-label="指定战术牌组，当前'+gear+'"')
  const chips=expanded?`<div class="cc-kits" aria-label="选择用于推演的牌组">
    ${['按敌情',...a.kits.map(p.deck)].map((name,i)=>
      btn('specify-'+i,name,'cc-pin','aria-pressed="'+(a.pin===i-1)+'"')).join('')}</div>`:''
  return `<section class="cc-page">
    <div class="cc-top"><span>留在队里</span>${pins}<small>可同时保留两人</small></div>
    <div class="cc-plan">${team}${choose}</div>${chips}
    <div class="cc-compare">
      <div class="cc-odds"><span>起手至少 2 张牌克制 ${p.element(a.enemy.element,a.enemy.element,17)}</span>${change('odds','%')}</div>
      <div class="cc-figures">${stat('入场盾','shield')}${stat('穿盾','pierce',' 张')}${stat('回复','heal',' 张')}</div>
    </div>
    ${insight(a,p)}
    <div class="cc-critical">${a.unchanged?'当前搭配已经适合这组敌牌。':'当前　'+label(a.before.set,p)}</div>
    <div class="cc-copy">${a.before.set.duet&&!a.after.set.duet?'换人将撤下合奏牌，第四格恢复原牌。':marginal?caution:
      a.after.set.duet?'保留两位合奏伙伴，沿用合奏牌。':'点牌组可自行指定。专属技能、信物和援护保持不变。'}</div>
    <div class="ft-choices">${btn('close',a.unchanged?'继续使用当前阵容':marginal?'保留原阵容':'暂不调整',marginal?'ft-action ft-gold':'ft-action')}
      ${a.unchanged?'':btn('adopt','采用方案',marginal?'ft-action':'ft-action ft-gold')}</div>
    </section>`
}
function receipt(a:Advice,p:ViewPort) {
  const {button:btn}=p
  return `<div class="cc-settled"><div>${a.after.set.team.map(p.portrait).join('')}</div>
    <h3>${label(a.after.set,p)}</h3>
    <p>原阵容　${label(a.before.set,p)}</p>
    <div class="ft-choices">${btn('restorekit',p.icon('rewind',16)+' 撤销调整','ft-action')}
      ${btn('close','稍后再战','ft-action')}${btn('fightnow','出战','ft-action ft-gold')}</div></div>`
}

