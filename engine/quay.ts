import type {Card} from './contracts'
import type {Harbor,Cruise,Passage,Soundings} from './harbor'
import type {Gear} from './loadout'
import {type Lane,light,openLane,live} from './crossing'
import {chart,coast,ruling,type Painter} from './seaboard'
import {drills,type Rehearsal} from './harbor-practice'
type Prize=NonNullable<ReturnType<Cruise['play']>>['prize']
type GameState=Parameters<Harbor['enter']>[0]
interface Port extends Painter {
  state:GameState
  harbor:Harbor
  open:(html:string,sub:string,stage:'dock'|'raid'|'result',log:boolean,focus?:string)=>void
  hall:()=>void
  supplies:()=>void
  manage:()=>void
  equipment:(gear:Gear)=>string
  sound:(key:string)=>void
  toast:(line:string)=>void
  save:()=>void
  reduced:()=>boolean
  pop:(title:string,body:string,style?:string)=>void
  list:(cards:readonly Card[])=>string
  matchups:()=>string
}
/** This screen is independent from expedition / league sessions. The saved
 * command advances before the visual exchange; disposing only stops the cue. */
export function quay(p:Port){
  const {button:btn,icon,state:st,harbor:H,sound,asset,name,pop}=p
  const art=chart(p)
  const school=drills(H,p)
  let rehearsal:Rehearsal|null=null
  let lastRoute=0
  let session:Cruise|null=null,prize:Prize=null
  let pick=-1, lane:Lane=0, route=0
  let flash:Passage|null=null
  let pulse:ReturnType<typeof setTimeout>|undefined,done:ReturnType<typeof setTimeout>|undefined
  const selected=()=>H.routes[route-1]!
  const progress=()=>st.harbor?.cleared??[]
  const ready=(n:number)=>H.routes[n-1]!.gate<=st.campaign.cleared
  const medals=()=>progress().length+' / '+H.routes.length
  const check=(n:number)=>progress().includes(n)
  const pending=()=>st.harbor?.active
  const style=(tag:string)=>'aria-label="'+tag+'"'
  const get=(s:Soundings)=>pick>=0&&s.intent?session?.preview(pick,lane)??null:null
  function cancel(){
    clearTimeout(pulse)
    clearTimeout(done)
    flash=null
  }
  function hall(focus?:string){
    cancel()
    session=null
    prize=null
    if(rehearsal){route=lastRoute;rehearsal=null}
    if(!ready(1))return
    route=pending()?.route||route||H.routes.find(r=>ready(r.n)&&!check(r.n))?.n||1
    const r=selected(),c=r.captain,ticket=pending(),mine=ticket||st.campaign
    const list=H.routes.map(q=>{
      const text=ready(q.n)?check(q.n)?'已胜':'可出战':Math.ceil(q.gate/5)+'-5 后开放'
      const who=q.captain
      return btn('qroute-'+q.n,`${art.hero(who.captain)}
        <span><strong>${q.name}</strong><small>${who.team.map(name).join(' · ')}</small></span>
        ${!ready(q.n)?'<i>'+icon('lock',13)+' '+text+'</i>':check(q.n)?'<i>'+icon('check',18)+'已胜</i>':icon('next',14)}`,
      'qt-route',style('第 '+q.n+' 航线 '+q.name+' '+text)+' aria-pressed="'+(q.n===route)+'"'+(ticket||!ready(q.n)?' disabled':''))
    }).join('')
    const team=mine.team.map(name).join(' · ')
    const controls=ticket?
      btn('qcancel','放弃本场','qt-link'):btn('qmanage','调整远征编队 '+icon('next',16),'qt-link')
    const reward=ticket?'第 '+(ticket.line.length+1)+' / '+H.limit+' 拍，已保存':check(route)?
      '再次获胜 · 各得 12 经验':'首胜 · 契约信 × 2 · 各得 45 经验'
    p.open(`<div class="qt-dock" role="region" aria-label="双灯守港航线">
      <section><div class="qt-heading">
        <div><small>六条航线 · 已守住 ${medals()}</small><h1>守住两座灯塔</h1></div>
        ${btn('qschool','<img alt="" src="'+asset('twin-star.webp')+'"><span>末拍演练<small>'+school.count()+'</small></span>'+icon('next',15),'qt-school')}</div>
        <p>每拍选一张牌，部署到西路或东路。${H.limit} 拍内熄灭两座敌塔，或在最后保住更多亮塔。</p>
        <div class="qt-routes">${list}</div></section>
      <section class="qt-berth"><div class="qt-scenery">
        <img class="qt-cover" src="${asset('twin-sea.webp')}" alt="">
        <img class="qt-tower" src="${asset('twin-sun.webp')}" alt="">
        <div><small>航线 0${route}　·　${c.team.map(name).join(' / ')}</small>
        <h2>${r.name}</h2>
        <span>敌塔各 ${r.hp} 灯火${r.shield?' · '+r.shield+' 盾':''}</span></div></div>
        <div class="qt-notes">
          <p>${r.tip}</p>${btn('qfoe',icon('cards',17)+' 敌方牌组 '+icon('next',16),'qt-link')}
          <div class="qt-staff">${art.pair(mine.team)}<span><small>${ticket?'本场编队':'跟随远征编队'} · ${p.equipment(mine)}</small><b>${team}</b></span>${controls}</div>
          <footer><span>${reward}</span>${btn('qstart',ticket?'继续守港':check(route)?'再次出战':'开始守港','ft-action ft-gold')}</footer>
        </div>
      </section>
    </div>`,'','dock',!!st.harbor?.last,focus)
  }
  function learn(n:number){
    if(flash||!ready(1))return
    const start=school.attempt(n)
    if(!start)return p.toast('这道演练暂时无法打开')
    if(!rehearsal)lastRoute=route
    rehearsal=start
    session=start.run
    prize=null
    route=n
    sound('draftLock')
    reset()
  }
  function graded(v:Soundings,play:Rehearsal){
    const {item:o,preview}=play,win=v.winner==='player',next=school.next(o)
    const step=v.record[v.record.length-1]!
    const heading=win?preview?'试算通过':'守住了':'再想一手'
    const retry=btn('qlearn-'+o.n,'再试本题','ft-action'+(win?'':' ft-gold'))
    const onward=next?btn('qlearn-'+next,'下一题','ft-action ft-gold'):btn('qhome','返回航线','ft-action ft-gold')
    p.open(`<div class="qt-wrap qt-finished" role="region" aria-label="末拍演练结果">
       ${art.columns(v.field,null,0,null)}
       <section><small>末拍演练 · ${o.title}　${school.count()}</small><h1>${heading}</h1>
       <strong>${ruling(v.field)}</strong>
       <p>${step.move.card.name} · ${coast(step.move.lane)}路　${btn('qread-'+(v.record.length-1),'查看伤害 '+icon('next',15),'qt-link')}</p>
       <p>${win?o.answer:o.clue}</p>
       <footer>${retry}${win?onward:btn('qsolution','查看解法','ft-action')}</footer>
       ${btn('qschool','选择题目 '+icon('next',15),'qt-link')}</section></div>`,'演练','result',true)
  }
  function report(v:Soundings){
    if(rehearsal)return graded(v,rehearsal)
    const {field:s,winner:w,record}=v
    const win=w==='player'
    const line=prize?.first?'首次守住 · 契约信 +2 · 两人各得 45 经验、1 好感':win?
      '再次守住 · 两人各得 12 经验':w==='draw'?'双方同分，本场不计胜负。':v.route.tip
    const summary=win?'守港成功':w==='draw'?'灯火相映':'航线失守'
    p.open(`<div class="qt-wrap qt-finished" role="region" aria-label="双灯守港结算">
      ${art.columns(s,null,0,null)}
      <section><small>${v.route.name} · 第 ${record.length} 拍</small>
      <h1>${summary}</h1><strong>${ruling(s)}</strong>
        <p>我方 ${live(s.player)} 座 · 灯火 ${light(s.player)}　敌方 ${live(s.enemy)} 座 · 灯火 ${light(s.enemy)}</p>
        <p>${line}</p>
        ${btn('qlog','回看本场航迹 '+icon('next',16),'qt-link')}
        <footer>${btn('qhome','返回航线','ft-action')}${win&&prize?.tickets?btn('qsummon','去召唤','ft-action ft-gold'):btn('qstart','再战一次','ft-action ft-gold')}</footer></section>
    </div>`,'','result',true)
  }
  function table(focus?:string){
    const latest=session?.view()
    if(!latest)return
    if(!flash&&latest.winner)return report(latest)
    const m=get(latest)
    const question=rehearsal&&!rehearsal.preview?rehearsal.item:undefined
    const alternate=m&&!question?session?.preview(pick,lane?0:1)??null:null
    p.open(`<div class="qt-wrap" role="region" aria-label="双灯守港战场">
      ${art.columns(latest.field,latest.intent,lane,m,false,!!question)}
      ${art.rail(latest,pick,lane,m,false,alternate,question)}</div>`,
      rehearsal?'演练 '+route+'/6':latest.field.beat+' / '+H.limit+' 拍','raid',!!latest.record.length,focus)
  }
  function reset(){
    pick=-1
    lane=session?.view().intent?.lane??0
    table()
  }
  function begin(){
    if(flash||!route||!ready(route))return
    const active=pending()
    const run=active?H.resume(st):H.enter(st,route,Math.floor(Math.random()*4294967296))
    if(!run)return p.toast('当前阵容无法出战，请检查远征编队')
    session=run
    prize=null
    if(!active)p.save()
    sound('draftLock')
    reset()
  }
  function cast(){
    if(!session||flash)return
    const s=session.view()
    const result=session.play(rehearsal?.state??st,pick,lane)
    if(!result)return
    if(rehearsal){
      if(result.prize?.win)school.finish(route,rehearsal.preview)
    }else p.save()
    prize=result.prize
    const m=result.action
    const release=()=>{
      cancel()
      reset()
      if(prize)sound(prize.win?'win':'page')
    }
    const weapon=m.move.card.hero
    const strike=()=>sound(weapon?'weapon'+weapon:'hit')
    if(p.reduced()){strike();release();return}
    flash=m
    sound('magic')
    done=setTimeout(release,780)
    pulse=setTimeout(strike,307)
    p.open(`<div class="qt-wrap qt-locked" role="region" aria-label="双灯守港战场">
       ${art.columns(s.field,s.intent,lane,m,true)}
       ${art.rail(s,pick,lane,m,true)}</div>`,s.field.beat+' / '+H.limit+' 拍','raid',false)
  }
  function rules(){
    pop('双灯守港 · 规则',`<div class="qt-help">
      <h3>选牌，选航道，出击</h3>
      <p>双方各有西、东两塔。对方先亮出一张牌和航道。点手牌后可以点地图换路，伤害会即时试算。点「出击」才结算。键盘可用 1 到 4 选牌，方向键换路。</p>
      <p>跟对方去同一路，双方同时交锋。走另一路则分别攻塔，空塔只用余盾抵挡，不触发反伤或元素克制。塔熄灭后还能从该路出击，但不能再点亮它。</p>
      <h3>先比亮塔，再比灯火</h3>
      <p>熄灭对方两塔，或打完 ${H.limit} 拍就结算。优先比较还亮着的塔数，再比总灯火与余盾。双方最后一塔同时熄灭，比最后一击溢伤。完全同分为平局。</p>
      <h3>两条航道，独立连携</h3>
      <p>沿用远征 14 张牌，每方手牌 4 张，每出 1 张补 1 张。我方双塔各 ${H.health} 灯火，零盾开局。敌塔的初始灯火与护盾见航线。</p>
      <p>护盾、蓄势和上次元素留在原路。每次出牌 +1 星能，同路接不同元素触发连携，再 +1 星能。两路共用星能，满 3 后下一张自动强化。终击牌在第 4、8 拍获得加成。</p>
      <p>点敌方出牌可看克制关系。选牌后，两枚航道按钮分别显示本拍我方和敌方总灯火的变化。若会结束对局，直接显示胜负。末拍演练里默认隐藏试算，点提示栏可开启。</p>
      ${p.matchups()}</div>`,'wide')
  }
  const history=()=>session?.view()||H.log(st)
  function log(){
    const list=history()
    if(!list)return
    const rows=list.record.map((v,i)=>{
      const s=v.preview.after
      return btn('qread-'+i,`<b>${i+1}</b><span>${coast(v.move.lane)} · ${v.move.card.name}</span>
        <span>${coast(v.intent.lane)} · ${v.intent.card.name}</span>
        <strong>${light(s.player)} 比 ${light(s.enemy)}</strong>${icon('next',14)}`,'qt-row')
    }).reverse().join('')
    pop(list.route.name+' · 航迹','<p>左侧是我方，右侧是敌方。末列是拍末总灯火，点任一拍查看结算。</p>'+rows,'report')
  }
  function gear(mine:boolean){
    const v=session?.view(),c=selected().captain
    const cards=mine?v?.own:(v?.theirs??c.cards)
    if(!cards)return
    const source=v?.record.map(o=>mine?o.move.card.id:o.intent.card.id)??[]
    const used=cards.filter(a=>source.includes(a.id)),rest=cards.filter(a=>!source.includes(a.id))
    const entries=(items:readonly Card[])=>p.list(items.map(card=>({...card,desc:art.detail(card)})))
    pop(mine?'我方牌库':'敌方牌组 · '+c.name,
      (!mine&&v?.intent?art.threat(v):'')+
      '<p>含手牌在内，还剩 '+rest.length+' 张。'+(mine?'每拍部署一张，星能满时自动强化。':selected().tip)+'</p>'+
      entries(rest)+(used.length?'<h3>本场已出</h3>'+entries(used):''),'wide')
  }
  function back(){
    if(session)hall()
    else p.hall()
  }
  function select(index:number){
    if(flash||!session?.view().hand[index])return
    pick=index
    sound('tap')
    table('qcard-'+index)
  }
  function move(i:Lane){
    const v=session?.view()
    if(!v?.intent||flash||!openLane(v.field,i))return
    lane=i
    sound('tap')
    table('qlane-'+i)
  }
  const commands={
    qschool:()=>pop('末拍演练',school.list(),'wide'),
    qlearn:(n:string)=>learn(Number(n)),
    qtip:()=>{if(rehearsal)pop('演练提示',school.prompt(rehearsal.item,rehearsal.preview))},
    qreveal:()=>{if(rehearsal){rehearsal.preview=true;table()}},
    qsolution:()=>{
      if(!rehearsal||!session?.view().winner)return
      pop(rehearsal.item.title,'<p>'+rehearsal.item.answer+'</p><div class="ft-choices">'+
        btn('qschool','选择题目','ft-action')+btn('qlearn-'+route,'重新演练','ft-action ft-gold')+'</div>')
    },
    qhome:()=>hall(),qback:back,qstart:begin,qhelp:rules,qsummon:p.supplies,
    qcard:(i:string)=>select(+i),qlane:(i:string)=>{if(i==='0'||i==='1')move(i==='0'?0:1)},
    qroute:(i:string)=>{if(!pending()&&H.routes[+i-1]&&ready(+i)){route=+i;sound('page');hall('qroute-'+i)}},
    qcast:cast,qlog:log,qmine:()=>gear(true),qfoe:()=>gear(false),qmanage:p.manage,
    qread:(i:string)=>{
      const m=history()?.record[+i]
      if(m)pop('守港结算',art.analysis(m)+btn('qlog','返回航迹','ft-action'))
    },
    qprobe:()=>{
      const s=session?.view(),m=s&&get(s)
      if(m)pop('本拍试算',art.analysis(m))
    },
    qcancel:()=>pop('放弃守港','<p>结束当前守港战，本场不发奖励。远征、牌会和巡夜的进度各自保留。</p><div class="ft-choices">'+
      btn('qabort','确定放弃','ft-action')+btn('close','继续保留','ft-action ft-gold')+'</div>'),
    qabort:()=>{if(H.leave(st)){p.save();hall()}},
  }
  function key(e:KeyboardEvent){
    if(flash)return
    if(e.key==='Escape'){e.preventDefault();back();return}
    if(!session||session.view().winner)return
    if(/^[1-4]$/.test(e.key))select(Number(e.key)-1)
    else if(e.key==='ArrowLeft'||e.key==='ArrowRight')move(e.key==='ArrowLeft'?0:1)
    else return
    e.preventDefault()
  }
  return {commands,key,cancel,busy:()=>!!flash}
}

