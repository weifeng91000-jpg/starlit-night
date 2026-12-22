/** Pure views. Neither route selection nor a replay receives the shuffle seed,
 * a concealed pile, or methods for granting items. */
import type { createRelay } from './relay'
import type { Receipt } from './watchbook'
import { lights, type Light } from './light'
import type { Card } from './contracts'
type Relay=ReturnType<typeof createRelay>
type Journey=ReturnType<Relay['view']>
type Route=Journey['routes'][number][number]
type Team={team:number[];deck:string;mix?:string[];bonus?:number}
interface Log {nights:number;defended:number;perfect:number;lamps:Light[]}
interface Port {
  asset:(file:string)=>string
  button:(cmd:string,label:string,css:string,attrs?:string)=>string
  icon:(id:string,n:number)=>string
  mark:(id:string,n:number)=>string
  foe:(enemy:Route['stage'],mini?:boolean)=>string
  name:(id:number)=>string
  portrait:(id:number)=>string
  deck:(team:Team)=>string
  label:(stageId:number)=>string
  list:(cards:Card[],note?:(id:string)=>string)=>string
}
const time=['','初更','二更','三更']
const district=['','港湾巡查','长街守夜','城门决战']
const categories=Object.keys(lights) as Light[]
const tones:Record<Light,string>={
  bow:'#dcadff',tide:'#8aebff',edge:'#ff9998',guard:'#82ecc4',
  ember:'#ffa167',echo:'#ffbbe9',moon:'#b1caff',star:'#ffda86',
}
// The bright centre of each lamp is projected in Blender before downsampling.
const cores:Record<Light, [number,number,string]>={
  bow:[50,53,'#b74aff'],tide:[50,39,'#23ebff'],edge:[54,72,'#ff7067'],guard:[57,56,'#3dffa3'],
  ember:[50,47,'#ff6409'],echo:[47,46,'#ff90fe'],moon:[68,47,'#489aff'],star:[63,45,'#70efff'],
}
function lampStyle(k:Light) {
  const [x,y,glow]=cores[k]
  return `--lamp:${tones[k]};--lx:${x}%;--ly:${y}%;--glow:${glow}`
}
const lampNames=(keys:readonly Light[])=>keys.map(k=>lights[k].name).join(' · ')
const watchTitle=(n:number)=>time[n]
function create(p:Port) {
  const {button:btn,icon}=p
  const art=(k:Light)=>`<img class="sw-lamp" draggable="false" alt="" src="${p.asset('light-'+k+'.webp')}">`
  const radiant=(k:Light)=>`<i class="sw-glass">${art(k)}</i>`
  const seal=()=>`<span class="sw-seal">${p.mark('compass',18)}</span>`
  const link=(cmd:string,title:string,symbol='info')=>btn(cmd,icon(symbol,16)+title,'sw-link')
  function team(config:Team,available=false) {
    return `<div class="sw-team">
      <span class="sw-pair">${config.team.map(p.portrait).join('')}</span>
      <span><b>${config.team.map(p.name).join(' · ')}</b><small>${p.deck(config)}${config.bonus?'　初始盾 +'+config.bonus:''}</small></span>
      ${available?link('watchmap','调整','cards'):'<i>'+icon('lock',14)+' 阵容锁定</i>'}</div>`
  }
  function item(k:Light,collected:boolean,active:boolean) {
    return btn('watchinfo-'+k,art(k)+`<span>${lights[k].name}</span>${collected?'<b>'+icon('check',12)+'</b>':''}`,
      'sw-item'+(collected?' sw-found':'')+(active?' sw-live':''),
      `style="${lampStyle(k)}" aria-label="${lights[k].name} · ${active?'生效中':collected?'已点亮':'未点亮'}，查看灯规"`)
  }
  function hall(log:Log|undefined,loadout:Team,saved?:Journey|null) {
    const bank=log?.lamps||[]
    const active=saved?.battle?.light as Light[]|undefined
    const action=saved?time[saved.watch]+' · '+({route:'选路',play:'继续交锋',result:'查看胜负',done:'归港'}[saved.phase]):'提灯出发'
    const text=saved?time[saved.watch]+' · 已胜 '+saved.wins+' 更，走完本夜再收灯领奖。':'三更各战一局，每局最多四拍。赢下两更即可守住星港。'
    const lineup=categories.map(k=>item(k,bank.includes(k),!!active?.includes(k))).join('')
    return `<section class="sw-hall">
      <div class="sw-heading">
        <span class="sw-kicker">${seal()} 星港守夜人 ${seal()}</span>
        <h1>一夜三更</h1><p>${text}</p>
      </div>
      <div class="sw-shelf">
        <div class="sw-shelf-title"><span>灯藏　<b>${bank.length}</b> / ${categories.length}</span>
          <small>${bank.length===categories.length?'八灯齐明 · 额外奖励已领取':'赢得该更可点亮新灯，集齐再得 2 封契约信'}</small></div>
        <div class="sw-collection">${lineup}</div>
        <div class="sw-stats"><span>巡夜 <b>${log?.nights||0}</b></span><span>守住 <b>${log?.defended||0}</b></span>
          <span>全胜 <b>${log?.perfect||0}</b></span>${log?.nights?link('watchhistory','上夜回看','rewind'):''}</div>
      </div>
      <div class="sw-berth">
        ${team(loadout,!saved)}
        <div class="sw-launch">
          <div class="sw-pay">${icon('mail',18)} 赢两更 1 封 · 全胜 2 封</div>
          ${btn('watchbegin',action+icon('next',19),'ft-action ft-gold')}
        </div>
        ${saved?link('watchabort','结束本夜','close'):''}
      </div>
    </section>`
  }
  function rule(k:Light,label='') {
    return `<div class="sw-rule" style="${lampStyle(k)}">${art(k)}
      <span><b>${lights[k].name}</b>${label?'<em>'+label+'</em>':''}<small>${lights[k].text.replace('，','，<i>')}</i></small></span></div>`
  }
  function stages(j:Journey) {
    return `<div class="sw-chain" aria-label="巡夜进度">${[1,2,3].map(n=>{
      const entry=j.history[n-1]
      const status=entry?.winner==='player'?'胜':entry?.winner==='enemy'?'负':''
      const cls=status?(status==='胜'?'sw-win':'sw-loss'):n===j.watch?'sw-now':''
      return `<span class="${cls}"><i>${status||n}</i>${time[n]}</span>`
    }).join('')}</div>`
  }
  function route(j:Journey,bank:Light[]) {
    const n=j.watch
    const carry=j.history[n-2]?.light.at(-1)
    const upcoming=j.routes[n]
    const choices=j.routes[n-1]!.map(({stage:s,light:k},i)=>{
      const counts=new Map<string,number>()
      s.cards.forEach(c=>counts.set(c.element,(counts.get(c.element)??0)+1))
      const elements=[...counts].sort((a,b)=>b[1]-a[1]).map(([e,m])=>`<span>${p.mark(e,15)}${e} ${m}</span>`).join('')
      const left=i===0
      return `<section class="sw-way" style="${lampStyle(k)}">
        <div class="sw-shade">${p.foe(s)}
          <span class="sw-place">${p.label(s.id)}</span>${bank.includes(k)?'':`<span class="sw-unseen">未点亮</span>`}</div>
        <div class="sw-pocket">
          <div class="sw-who"><h2>${s.name}</h2>
            ${btn('watchscout-'+i,icon('eye',16)+' 敌牌','sw-link',`aria-label="查看${s.name}的巡夜牌组"`)}</div>
          <div class="sw-suits">${elements}</div>
          ${rule(k)}
          ${btn('watchpick-'+i,'<kbd class="sw-key">'+(left?1:2)+'</kbd>'+(left?'走左路':'走右路')+icon('next',16),'ft-action sw-path',
            `aria-label="${left?'走左路':'走右路'} · ${s.name} · ${lights[k].name}"`)}
        </div></section>`
    }).join('')
    const prompt=carry?`<button class="sw-still" data-ft="watchinfo-${carry}" style="${lampStyle(carry)}">
        ${art(carry)} <b>沿用${lights[carry].name}</b>　${lights[carry].text} ${icon('info',14)}</button>`:
      '<p>灯规对双方生效。选中的灯还会照亮下一更。</p>'
    const preview=upcoming?upcoming.map(({stage:s,light:k},i)=>
      btn('watchnextinfo-'+i,art(k)+`<span><b>${lights[k].name}</b><small>${s.name}</small></span>`,'sw-peek',`style="${lampStyle(k)}" aria-label="预看${lights[k].name}和${s.name}"`)
    ).join(`<em>或</em>`):''
    return `<section class="sw-cross">
      <div class="sw-heading">${stages(j)}<h1>${district[n]}</h1>${prompt}</div>
      <div class="sw-ways">${choices}</div>
      <footer>${preview?'<span>下更二选一</span>'+preview:
        `<span>只剩最后一更 · ${j.wins===2?'守城已成，争取全胜':j.wins===1?'再赢一局守住星港':'为最后一盏灯而战'}</span>`}</footer>
    </section>`
  }
  function scout({stage:s,light:k}:Route, carry?:Light) {
    const tally=new Map<string,number>()
    s.cards.forEach(c=>tally.set(c.id,(tally.get(c.id)||0)+1))
    const cards=[...new Map(s.cards.map(c=>[c.id,c])).values()]
    return `<div class="sw-rules">${carry?rule(carry,'沿用'):''}${rule(k,'本更')}</div>
      <p>${s.rule||'每更重新洗牌。双方共享灯规，敌方也能获得加成。'}</p>
      <h3>${s.name} · 实战牌组 14 张</h3>${p.list(cards,id=>'<em>× '+tally.get(id)+'</em>')}`
  }

  function histories(j:Journey) {
    return `<section class="sw-log">${j.history.map(({winner,light,side,reason,turn},i)=>{
      if(!winner)return ''
      const k=light[light.length-1]!
      const s=j.routes[i]![side]!.stage
      return btn('watchframe-'+i,`<b>${time[i+1]}</b>${p.foe(s,true)}
       <span><b>${s.name}</b><small>${lampNames(light)}</small></span>
       <span class="sw-score">${winner==='player'?'胜':'负'} · ${turn} 拍<small>${reason}</small></span>
       ${icon('rewind',18)}`,'sw-log-row '+(winner==='player'?'sw-win':'sw-loss'),
       `style="${lampStyle(k)}" aria-label="复盘${time[i+1]} · ${s.name}"`)
    }).join('')}</section>`
  }
  function result(j:Journey,receipt?:Receipt) {
    const done=j.phase==='done'
    const w=j.history.at(-1)!
    const light=w.light.at(-1)!
    const won=w.winner==='player'
    const title=done?(j.wins===3?'三更全胜':j.won?'星港无恙':'灯火将熄'):(won?'守住'+time[j.watch]:'失守'+time[j.watch])
    const head=done?['今夜未能守城，再试另一组灯规。','今夜守住一更，离守城还差一胜。','三更守住两更，城中万家灯火如常。','三更尽守，远航的船只已平安入港。'][j.wins]:
      (w.reason==='生命归零'?(won?'击退敌人':'我方倒下'):w.reason)+'　'+j.battle?.player.hp+' 比 '+j.battle?.enemy.hp+'　·　下更沿用'+lights[light].name
    const display=(done?j.history:[w]).map((entry,i)=>{
      const k=entry.light.at(-1)!
      return `<span class="${entry.winner==='player'?'sw-wick':'sw-ash'}" style="${lampStyle(k)};--wait:${i*.14}s">${radiant(k)}</span>`
    }).join('')
    const earned=receipt?`<div class="sw-earned">
      ${receipt.tickets?'<b>'+icon('mail',20)+' 契约信 × '+receipt.tickets+'</b>':''}
      ${receipt.xp?'<span>两人各得 '+receipt.xp+' 经验'+(receipt.bond?' · 好感 +'+receipt.bond:'')+'</span>':''}
      ${receipt.fresh.length?'<span>新点亮　'+lampNames(receipt.fresh)+'</span>':''}
      ${receipt.bonus?'<span>八灯齐明 · 已含集齐奖励 '+receipt.bonus+' 封</span>':''}
      </div>`:''
    return `<section class="sw-after${done?' sw-arrival':''}">
      <div class="sw-heading">${stages(j)}<div class="sw-crown" aria-hidden="true">${display}</div><h1>${title}</h1><p>${head}</p></div>
      ${histories(j)}${earned}
      <div class="ft-choices">
       ${done?btn('watchmap','远征地图','ft-action'):btn('watchhall','稍后继续','ft-action')}
       ${done&&receipt?.tickets?btn('summon','契约召唤','ft-action'):''}
       ${btn(done?'watchhall':'watchadvance',done?'返回灯藏':('前往'+time[j.watch+1])+icon('next',17),'ft-action ft-gold')}
      </div></section>`
  }
  function rules() {
    return `<h3>选路时，敌人和灯规一同确定</h3>
      <p>每更从两条路选一条。新灯立即亮起，能照到下一更结束。双方都能用灯规，出发前也能看下更的两个选择。</p>
      <h3>每更只打一局，四拍定胜负</h3>
      <p>每局重置生命、护盾和星能，重新洗牌抽六张，可换一张。生命高者赢，同血先比余盾。双方归零且余盾相同，再比超出生命的伤害。仍相同则你赢。</p>
      <p>出发后阵容固定。选敌牌可看实际招式，选手牌会标出哪一方触发了灯规。蓄满三格星能可强化一次，敌方满格时自动强化。</p>
      <h3>走完三更再结算</h3>
      <p>每胜一更，两名伙伴各得 12 经验，点亮当更新选的灯。二胜守城，伙伴好感各加 1，获得 1 封契约信。三胜共得 2 封。首次集齐八盏灯，另得 2 封。</p>
      <p>可随时暂离，返回三更巡夜继续。提前结束会放弃本夜全部收益。</p>`
  }
  function info(k:Light,bank:Light[]) {
    return `<div class="sw-rules">${rule(k,bank.includes(k)?'已点亮':'未点亮')}</div>
       <p>选路后，灯规在本更和下一更同时影响双方。赢下选中它的那一更，并走完三更，就能把这盏灯收入灯藏。</p>`
  }
  function band(keys:Light[]) {
    return btn('watchactive',keys.map(k=>`<span data-lamp="${k}" style="${lampStyle(k)}">${radiant(k)}${lights[k].name}<b></b></span>`).join('')+icon('info',15),
      'sw-band','aria-label="查看当前灯规 · '+lampNames(keys)+'"')
  }
  return {hall,route,scout,result,histories,info,rules,band,rule}
}
export const lanterns=Object.freeze({create,watchTitle,lampNames})

