import type {Frame,After} from './trace'
import type {Card,Element} from './contracts'
import {TURNS,verdict} from './round'
import {ENERGY_MAX,energy} from './energy'
import {cardface} from './cardface'

// The on-table conversation inspects only a face-up snapshot. There is no
// submit function here. Returning a card never plays it or draws a new one.
type Board=Omit<Frame,'index'|'boost'>&{team:number[];phase:string}
type Outcome={player:After;enemy:After;winner:'player'|'enemy'|null}
type Engine={
  strong:Record<Element,readonly Element[]>
  link:(a:Element|'',b:Element)=>string
  rehearse:(frame:Frame,i:number,use:boolean)=>Outcome|null
}
type Entry={card:Card&{desc?:string}; index:number; use:boolean; out:Outcome; counter:boolean; link:string}
type Metric=(row:Entry)=>number
type Pair=[Entry,Entry]
type Idea={title:string;ask:string;why:string;metric:Metric;after:(v:Entry)=>string}
type Case=Idea&{pair:Pair;correct:0|1;hero:number}
type Art={
  icon:(n:string,size:number)=>string
  button:(key:string,html:string,style:string,rest?:string)=>string
  img:(id:number)=>string
  name:(id:number)=>string
  colors:Record<Element,string>
  art:(card:Card)=>string
}
const intro=[
 ['看右侧意图，点一张手牌','每局最多四拍。比剩余生命，先赢两局。'],
 ['敌人亮了牌，先看它怕什么','克制多 3 攻。下张换元素，还能连携。'],
 ['别忘了护盾能留下来','有盾也怕穿盾。点手牌看交锋结果。'],
 ['受伤后再接水牌','先回血再受击。治疗不会超过生命上限。'],
 ['从本关起，出牌会积攒星能','出一张加 1，换元素再加 1。满 3 可强化。'],
 ['第三拍，蛾后会加 3 攻','留一手回复或厚盾，留意敌方的强化。']
] as const
const lines=[
 ['',''],
 ['眼力不错。来，替我选个落点。','再看看这两张。把弦拉满，时机更要选准。'],
 ['你和我，果然合拍。','别急，跟着我的拍子再算一次。'],
 ['猜中了。下次换你考我。','差一点点。看好，我再演一遍。'],
 ['就照你的判断来。','别让火光遮住眼睛。再看一次。'],
 ['漂亮，接下来交给我。','先别落子。这里藏着一步。'],
 ['你也看清了。','镜子里，还有另一种结果。'],
 ['好眼力。','慢一点。你漏看了一处。'],
 ['这一招，我认同。','我们先把两种结果比完。']
] as const
const life=(r:Entry)=>r.out.player.hp+' 比 '+r.out.enemy.hp
function result(r:Entry){
 const {player:p,enemy:e,winner}=r.out
 return winner?(winner==='player'?'本局胜':'本局负')+' · '+verdict(p,e):'拍后生命 '+life(r)
}
function lessons(v:Board,c:Engine,use:boolean):Case[]{
 if(v?.phase!=='play'||!v.intent||v.hand.length<2||v.master||v.light||v.tier||v.stageId>30)return []
 const ours=v.player, foe=v.intent.element
 const full=ours.energy===ENERGY_MAX, spend=full&&use
 const {stageId,round,turn,hand,intent,player,enemy}=v
 const frame={stageId,round,turn,hand,intent,player,enemy,boost:spend,index:0}
 const option=(card:Card,i:number,raised:boolean):Entry=>{
   const out=c.rehearse(frame,i,raised)!
   return {card,index:i,use:raised,out,counter:c.strong[card.element].includes(foe),link:c.link(ours.last,card.element)}
 }
 const a=v.hand.map((card,i)=>option(card,i,spend))
 const canHold=a.some(t=>t.out.winner!=='enemy')
 const end=v.turn===TURNS
 const topics={
  counter:{title:'看克制',ask:'哪一张能克制对面的'+foe+'牌？',metric:t=>Number(t.counter),
    why:'看这拍的敌牌元素。'+(Object.keys(c.strong) as Element[]).filter(x=>c.strong[x].includes(foe)).join('、')+'克'+foe+'，多 3 点攻击。',
    after:t=>t.counter?t.card.element+'克'+foe+' · 攻击 +3':'没有克制加成'},
  link:{title:'接连携',ask:'上张是'+ours.last+'，接哪张能连携？',metric:t=>Number(!!t.link),
    why:'看自己上一张牌。切换元素就会连携，额外效果由接上的元素决定。',after:t=>t.link||'同元素 · 无连携'},
  both:{title:'两种加成',ask:'上张是'+ours.last+'，哪张能克制又连携？',metric:t=>Number(t.counter&&!!t.link),
    why:'对面出'+foe+'，你上张出'+ours.last+'。既要克制对面，又要换掉自己的元素。',after:t=>[t.counter?'克制 +3':'',t.link].filter(Boolean).join(' · ')||'都未触发'},
  block:{title:'接重击',ask:'哪一张能挡下更多伤害？',metric:t=>t.out.player.blocked,
    why:'旧盾和新盾会叠加。挡掉多少要看敌方的实际攻击，没用完的盾能留到局末。',after:t=>'格挡 '+t.out.player.blocked+' · 余盾 '+t.out.player.shield},
  punch:{title:'绕开盾',ask:'哪一张能穿过对方的盾？',metric:t=>+(t.out.player.pierce&&t.out.enemy.shield>0),
    why:'月连携和部分招式能穿盾。伤害直接打到生命，盾留在原处，靠格挡触发的反伤也就落空。',after:t=>(t.out.player.pierce?'穿盾':'敌挡 '+t.out.enemy.blocked)+' · 伤敌 '+t.out.player.damage},
  recover:{title:'有效治疗',ask:'现在，哪一张实际回得更多？',metric:t=>t.out.player.heal,
    why:'治疗先于攻击。你现在最多能补 '+(ours.maxHp-ours.hp)+' 点。接水连携还能多治疗 3 点。',after:t=>'回复 '+t.out.player.heal+' · 拍后生命 '+t.out.player.hp},
  store:{title:'蓄势',ask:'哪一张给下拍留下更多蓄势？',metric:t=>t.out.player.charge,
    why:'蓄势留给下一拍，自动加到攻击里，只生效一次。换局前没用掉的会消失。',after:t=>'下拍攻击 +'+t.out.player.charge},
  hit:{title:'算伤害',ask:'哪张结算后让对方剩血更少？',metric:t=>-t.out.enemy.hp,
    why:'把连携、克制和蓄势都算上。还要看对方会不会先回复，能不能挡下这次攻击。',after:t=>'伤敌 '+t.out.player.damage+' · 敌余 '+t.out.enemy.hp},
  live:{title:'保住生命',ask:'打完这一拍，哪张让你留更多血？',metric:t=>t.out.player.hp,
    why:'先治疗和加盾，然后双方同时攻击。也要算上反伤和敌方的克制。',after:t=>'受伤 '+t.out.enemy.damage+' · 我余 '+t.out.player.hp},
  win:{title:'收下这局',ask:'哪张现在就能拿下本局？',metric:t=>+(t.out.winner==='player'),
    why:'先比剩余生命，相同就比护盾。普通远征两项都相同时，你拿下这局。',after:t=>result(t)},
  energy:{title:'攒星能',ask:'哪张出完，星能会更多？',metric:t=>t.out.player.energy??0,
    why:'每张回 1 格，连携再回 1 格。上限 3 格，没用完的能留到下一局。',after:t=>'拍后星能 '+t.out.player.energy+' / 3'},
  disrupt:{title:'拆强化',ask:'哪张能削弱这次敌方强化？',metric:t=>Number(t.counter),
    why:'敌方满能时一定会强化。用克制牌压制它，'+foe+'强化会从「'+energy.effect(foe,false).label+'」降到「'+energy.effect(foe,true).label+'」。',
    after:t=>t.counter?'敌方强化受克':'敌方完整强化'}
 } satisfies Record<string,Idea>

// Keep answers varied without touching the shuffle stream. Don't teach
 // preserving a bonus when that option immediately ends the round.
 type Key=keyof typeof topics
 const ordered=new Set<Key>()
 const add=(...keys:Key[])=>keys.forEach(k=>ordered.add(k))
 if(v.turn>1||v.stageId!==1)add('win')
 if(v.enemy.energy===ENERGY_MAX)add('disrupt')
 if(!end&&v.stageId===4)add('energy')
 if(!end&&v.stageId===2)add('block','punch')
 if(!end&&v.stageId===3)add('recover','live')
 if(v.stageId===5&&v.turn===3)add('live','block')
 if(v.stageId===1){
   if(v.turn===1&&v.round===1)add('counter')
   else if(v.turn===2)add(v.round===1?'link':'both')
   else if(v.turn===3)add('both','punch')
 }
 if(!end&&v.round>1&&v.turn===1)add('store','punch')
 add('both','punch','recover','energy','link','counter','block','store','hit','live')
 const matches:Case[]=[]
 for(const k of ordered){
   const idea:Idea=topics[k]
   const pool=k==='punch'?a.filter(t=>t.out.enemy.shield+t.out.enemy.blocked>0):
    k==='store'||k==='energy'?a.filter(t=>!t.out.winner):a
   if(pool.length<2)continue
   // A concept can be right while playing its example immediately loses.
   // Prefer an equally good example that survives, or teach a different topic.
   const sorted=pool.slice().sort((x,y)=>idea.metric(y)-idea.metric(x)||
      Number(x.out.winner==='enemy')-Number(y.out.winner==='enemy'))
   const first=sorted[0]!
   if(canHold&&first.out.winner==='enemy')continue
   if(idea.metric(first)===idea.metric(sorted.at(-1)!))continue
   // Prefer the closest rival or one with a high printed attack.
   const alt=sorted.slice(1).filter(t=>idea.metric(t)<idea.metric(first)).sort((x,y)=>y.card.attack-x.card.attack)[0]!
   const left=(first.index+v.round+v.turn+v.stageId+matches.length)%2
   const correct=left===0?0:1
   const hero=v.team[(v.turn+v.round+matches.length)%2]!
   matches.push({...idea,pair:correct===0?[first,alt]:[alt,first],correct,hero})
   if(matches.length===3)break
 }
 return matches
}
function portrait(id:number,g:Art){
 return `<span class="ws-avatar"><img alt="" src="${g.img(id)}" style="${cardface.focus(id)}"></span>`
}
function invite(v:Board,g:Art,first:boolean){
 const hero=v.team[(v.turn+v.round)%2]!
 const title=first&&v.round===1&&v.turn===1?intro[0]:
    v.turn===TURNS?['最后一拍，守住领先','比剩余生命，再比护盾。同分你赢。']:
    v.turn>1&&v.player.last&&v.stageId!==4?
      ['上张是'+v.player.last+'，换元素能连携', v.player.charge?'你有 '+v.player.charge+' 点蓄势，已经算进攻击。':'余牌带到下一局，最多补三张。']:
      intro[v.stageId]!
 return g.button('whisper',`${portrait(hero,g)}<span><b>${title[0]}</b><small>${title[1]}</small></span><em>${g.name(hero)}<i>考考我 ${g.icon('next',11)}</i></em>`,'ws-invite',
   `aria-label="与${g.name(hero)}试两张牌，${title[0]}。${title[1]}"`)
}
function render(v:Board,items:Case[],current:number,answer:number|undefined,g:Art){
 const item=items[current]!
 const {hero,pair,correct}=item
 const verdictKnown=answer!==undefined
 const same=answer===correct
 const say=lines[hero]![same?0:1]
 const card=(t:Entry,k:number)=>{
   const {card:c,index}=t
   const tag=[c.attack&&'攻 '+c.attack,c.shield&&'盾 '+c.shield,c.heal&&'疗 '+c.heal].filter(Boolean).join('　')
   const label=(k?'乙':'甲')+' · '+c.name
   const warning=t.out.winner==='enemy'?' · 本局负':''
   const row=verdictKnown?`<span class="ws-score">${item.after(t)}${item.after===result?'':warning}</span><span class="ws-pulse">我 ${t.out.player.hp}　<span>余盾 ${t.out.player.shield}</span>　敌 ${t.out.enemy.hp}</span>`:''
   const outcome=!verdictKnown?'':(k===correct?' · 符合条件':' · 另一种结果')+warning
   const option=verdictKnown?'keepcard-':'guess-'
   return g.button(option+k,`<i>${verdictKnown&&correct===k?'✓ ':''}手牌 ${index+1}　${c.element}${t.use?' ✦':''}</i>
      <span class="ws-charm">${g.art(c)}</span><b>${c.name}</b><span>${tag}</span>
      <small>${c.desc||''}</small>${row}<strong>${verdictKnown?'预选这张':'我选'+(k?'乙':'甲')} ${g.icon('next',13)}</strong>`,
      'ws-choice'+(verdictKnown&&k===correct?' ws-right':''),`style="--ink:${g.colors[c.element]}" aria-label="${label}${outcome}，${verdictKnown?'预选':'作答'}"`)
 }
 const x=v.intent as Card&{desc?:string}
 const stats=(t:Board['player'])=>[t.hp+' 血',t.shield?'盾 '+t.shield:'',t.charge?'蓄 '+t.charge:'',t.last?'上张'+t.last:''].filter(Boolean).join(' · ')
 const rule=(v as Board&{stage?:{rule?:string}}).stage?.rule
 const situation=`<span class="ws-sides"><span>我　${stats(v.player)}</span><span>敌　${stats(v.enemy)}</span></span>`
 const extras=[x.desc?.replace(/^(先治疗，再攻击|先加盾，再攻击|直接攻击)$/,''),rule].filter(Boolean).join(' · ')
 return `<div class="ws-body">
   <div class="ws-title">${portrait(hero,g)}
     <div><small>${g.name(hero)}　·　${item.title}　${current+1} / ${items.length}</small><b>${item.ask}</b></div></div>
   <div class="ws-info">
    <div class="ws-now"><span>${v.turn} / 4 拍　${x.element} · ${x.name}${v.enemy.energy===ENERGY_MAX?' ✦':''}</span><span>攻 ${x.attack}　盾 ${x.shield}${x.heal?'　疗 '+x.heal:''}</span></div>
    ${!verdictKnown?`${situation}${extras?'<small>'+extras+'</small>':''}`:''}
   </div>
   <div class="ws-pair">${card(pair[0],0)}${card(pair[1],1)}</div>
   <div class="ws-reply" role="status">${verdictKnown?`<b>${same?'答对了':'答案是「'+pair[correct].card.name+'」'}　${say}</b><p>${item.why}</p>`:
     `<p>${pair[0].use?'两张都按强化计算。':v.player.energy===ENERGY_MAX?'两张都按保留星能计算。':''}这里只试牌，回到牌桌再确认出牌。</p>`}</div>
   <div class="ws-tools">${g.button('close','回到牌桌','ft-action')}
     ${items.length>1?g.button('another','换一题 '+g.icon('next',14),'ft-action'):''}</div>
 </div>`
}
export const whisper=Object.freeze({lessons,invite,render})

