import type { Card, Element, Opponent } from './contracts'
import type { Frame, After, Reading } from './trace'
import { HEALTH } from './round'

// Starting HP, our two cards, two actual opposing cards in order, lesson and
// explanation. Scenarios are private exercises, independent of any save or AI.
type Topic=readonly [number,number,string,string,string,string,string,string]
const lessons:readonly Topic[] = [
  [16, 26, 'h13', 'h21', 'moth0', 'moth3', '留住一箭', '听潮能克火，还能给下一拍加 2 攻。接一张月牌穿过磷粉和光连携留下的盾，刚好多剩 1 点生命。'],
  [18, 26, 'h15', 'h11', 'moth1', 'moth2', '弓弦上劲', '先用听风引弦。弦月穿心吃到 3 点蓄势，还会再触发 3 点爆发。两拍都是月，照样能反超。'],
  [22, 24, 'dawn0', 'h23', 'moth3', 'shell2', '晚一点回潮', '让启明星先扛住磷粉。白浪接在光牌后多回 3 点，正好补回最后一拍的损失。'],
  [20, 20, 'cinder0', 'cinder1', 'mirror4', 'mirror3', '顺风点火', '赤羽的热风克水、留下 4 点蓄势。火羽克光，再叠火连携和爆发。两张牌的顺序比单张的攻击更重要。'],
  [20, 20, 'h15', 'h22', 'kite4', 'moth5', '蛾后的烈焰', '蛾后第三拍必定加攻。珍珠水幕先挡遮日，再接月牌克火。把穿心留给第二张反而能保住优势。'],
  [18, 24, 'h13', 'h31', 'shell1', 'shell2', '蚌壳里的潮声', '迎风架枪先蓄 2，换月得穿盾，再多 2 攻。两张牌都克水，最后要比的是蓄势用在了哪一拍。'],
  [20, 24, 'h11', 'h35', 'mirror3', 'mirror1', '一枪过镜', '别急着把绝技打在折射上。千樱吹雪等镜中人出现，一枪同时吃到蓄势、风连携、克制和破阵。'],
  [14, 24, 'h35', 'h11', 'shell0', 'shell4', '风在月后', '听风引弦克水，千樱吹雪克月。沉璧的盾会反伤，穿盾枪能直接避开反击。'],
  [20, 16, 'h13', 'tide2', 'shell2', 'mirror1', '把刀藏在潮墙后', '潮墙可以先挡溺歌、蓄势。踏月回身跟在水后有穿盾，镜中人没有格挡就打不出反伤。'],
  [18, 20, 'h33', 'h11', 'mirror1', 'shell1', '蚌母的回复', '落樱刺先穿镜中人，听风引弦切月再穿一次。蚌母两拍都能治疗，不能把伤害留在壳上。'],
  [20, 24, 'cinder1', 'h21', 'kite1', 'moth2', '打断鹰群', '火羽克风，听潮克火。先被飞翎追击，第二拍切水才能把损失补回来。'],
  [24, 26, 'wing1', 'h22', 'kite2', 'kite1', '等猎手露出破绽', '珍珠水幕先架盾，给猎手留下一点伤。光矢接水加盾，又克风，还能触发追击。'],
  [22, 26, 'wing1', 'h31', 'mirror0', 'kite2', '借力回身', '用迎风架枪先压低对方生命。逐猎的光矢第二拍吃到蓄势与追击，还能用光连携接住盘旋。'],
  [20, 20, 'wing1', 'h23', 'knight0', 'knight4', '让残阳落空', '逐猎的光矢先打圣铠，白浪留给残阳。白浪不带盾，敌人少 4 点破阵，你还能触发回潮。'],
  [26, 26, 'wing1', 'h25', 'kite5', 'knight4', '守住半血线', '光矢先压住俯冲，命中后我方还在半血以上。潮歌回响随后克火并治疗，隼王吃不到猎杀加攻。'],
  [14, 26, 'h13', 'glass1', 'mirror0', 'mirror1', '两次绕过镜面', '折羽先穿碎镜，还能破阵。踏月回身接在风牌后也穿盾。两面镜子都没机会反伤。'],
  [20, 20, 'h33', 'glass2', 'knight1', 'mirror1', '留盾给裁决', '镜阵挡下裁决并反击。落樱刺正好克月，还能避开镜中人。反过来出，反伤的就会是对面。'],
  [16, 26, 'h11', 'h35', 'mirror2', 'mirror1', '谁先拉弓', '逆弦本来就穿盾，先用听风引弦准备下一拍。千樱吹雪等镜中人带盾出现再打，风枪的破阵才值钱。'],
  [20, 24, 'h15', 'h31', 'mirror1', 'mirror0', '先吃一点反伤', '迎风架枪先承受一次反击，换来蓄势。弦月穿心接着穿盾并触发爆发，第二拍把损失拿回来。'],
  [20, 20, 'h13', 'glass1', 'mirror5', 'dragon2', '打碎倒影', '镜灵会放大每次格挡的反伤。折羽先破蚀月，再接月牌穿过余盾，星火也被月克制。'],
  [20, 22, 'oath0', 'oath1', 'knight0', 'knight2', '新开的圣誓', '让壁垒先挡圣铠。斩誓接住 3 点蓄势，触发爆发并穿盾。昼光格挡不到伤害，也就没法反击。'],
  [20, 20, 'h35', 'h22', 'kite2', 'knight1', '接住蓄势的裁决', '千樱吹雪趁盘旋带盾先破阵。珍珠水幕留着接裁决，水克光，回潮还能补回受伤的生命。'],
  [20, 18, 'h32', 'h21', 'knight0', 'knight3', '看牌面再破阵', '让听潮先克光、蓄势。惊铃接着克风。它看的是对手这一张牌上有没有盾，之前积下的盾不算。'],
  [20, 16, 'h31', 'h23', 'knight4', 'dragon4', '读出残阳', '白浪先克制残阳，牌面没有盾，避开破阵。再用迎风架枪克水，接上风连携，跟上衔潮的回复。'],
  [20, 24, 'h21', 'h35', 'knight5', 'knight0', '圣骑的奇数拍', '第三拍听潮先克光、蓄势。千樱吹雪留到圣铠，直接穿过两拍积下的盾，破阵看的是圣铠牌面。'],
  [26, 26, 'nova0', 'nova1', 'dragon0', 'dragon2', '双星接力', '星轨先克月、留下 4 点蓄势。赤曜接风得火连携，还能触发 5 点爆发。赤曜自己留下的蓄势要下一拍才能用。'],
  [24, 24, 'oath1', 'oath0', 'dragon1', 'dragon2', '借龙焰点剑', '壁垒先克风。斩誓接着克火，吃到蓄势和爆发，抢在对方的星火之前备好这一击。'],
  [24, 26, 'nova2', 'h33', 'dragon3', 'dragon4', '穿过古鳞', '落樱刺先绕过古鳞的反伤。彗尾切月克水，再趁对方有伤发动追击，压过衔潮的回复。'],
  [20, 22, 'h35', 'h23', 'mirror1', 'dragon0', '双生龙的獠牙', '千樱吹雪先穿镜，打出破阵。白浪放在龙牙这一拍，回潮在受伤前生效，能挺过最后一次穿盾。'],
  [20, 20, 'h25', 'nova0', 'dragon5', 'dragon2', '坠星之后', '星轨先克月，吃下葬星后还活着。古龙切火会额外加攻，用潮歌回响克火、回血，再把先前的蓄势打出去。'],
]
type Face=Card & {desc:string}
type Exchange={player:After;enemy:After;winner:string|null}
type Project=(frame:Frame,index:number,boost?:boolean)=>Exchange|null
type Stage=Opponent & {rule:string;cards:Face[]}
type Pair<T>=[T,T]
type Beat=Exchange & {move:Face;intent:Face}
type Row={p:number;e:number;win:boolean;beats:Pair<Beat>}
type Lesson={
  topic:string;why:string;stage:Stage;hand:Pair<Face>;foes:Pair<Face>
  hp:number;enemyHP:number;routes:Pair<Row>
}

/** This is a deterministic endgame exercise. Both sequences are resolved with
 * the same campaign functions as a hand preview, including the boss ability.
 * The opponent's two cards come from the stage catalogue, never a live deal. */
export function createSparring(cards:Record<string,Face>,stages:Stage[],play:Project){
  return function open(id:number):Lesson|null{
    const topic=lessons[id-1],stage=stages[id-1]
    if(!Number.isInteger(id)||!topic||!stage||stage.id!==id)return null
    const [hp,enemyHP,m1,m2,e1,e2,title,why]=topic
    const a=cards[m1],b=cards[m2],x=stage.cards.find(c=>c.id===e1),y=stage.cards.find(c=>c.id===e2)
    if(!a||!b||!x||!y)return null
    const hand:Pair<Face>=[a,b],foes:Pair<Face>=[x,y]
    function state(life:number,last:Element|'',t?:After):Reading{
      return {hp:t?.hp??life,maxHp:HEALTH,shield:t?.shield??0,charge:t?.charge??0,last,
        ...(id>=4?{energy:t?.energy??0}:{})}
    }
    function probe(i:number):Row|null{
      const run:Beat[]=[]
      let player=state(hp,''),enemy=state(enemyHP,'')
      for(const [step,intent] of foes.entries()){
        const move=hand[step===0?i:1-i]!
        const o=play({round:1,turn:3+step,stageId:id,hand:[move],intent,player,enemy,index:0,boost:false},0)
        if(!o||!!o.winner!==(step===1))return null
        run.push({...o,move,intent})
        player=state(hp,move.element,o.player)
        enemy=state(enemyHP,intent.element,o.enemy)
      }
      return {p:player.hp,e:enemy.hp,win:run[1]!.winner==='player',beats:[run[0]!,run[1]!]}
    }
    const one=probe(0),two=probe(1)
    if(!one||!two||one.win===two.win)return null
    return {topic:title,why,stage,hand,foes,hp,enemyHP,routes:[one,two]}
  }
}

type Port={
  btn:(cmd:string,title:string,cls:string,attributes?:string)=>string
  icon:(id:string,size:number)=>string
  sigil:(card:Face)=>string
  label:(card:Face)=>string
  el:(e:Element,text:string,size:number)=>string
  tone:Record<Element,string>
  asset:(s:string)=>string
}
export function sparringView(lesson:Lesson,choice:number,p:Port){
  const {stage,hand,foes,topic,hp,enemyHP,routes,why}=lesson
  const {btn,icon,el}=p
  const selected=choice===0||choice===1?routes[choice]:null
  const basics=(c:Face)=>[c.attack&&'攻 '+c.attack,c.shield&&'盾 '+c.shield,c.heal&&'疗 '+c.heal].filter(Boolean).join('　')
  const panel=`<section class="sp-line">
    <img src="${p.asset('form'+stage.id+'.webp')}" alt="">
    <div><small>${stage.name}　·　最后两拍</small><h3>${topic}</h3></div>
    <span>起始生命<b>我 ${hp}　敌 ${enemyHP}</b></span></section>`
  const field=`<div class="sp-opponents">${foes.map((c,i)=>`<div>
    <div><small>敌方第 ${3+i} 拍</small> <b>${el(c.element,c.element,15)} ${c.name}</b></div>
    <span>${basics(c)}</span><span>${c.desc}</span>
  </div>`).join('')}${icon('next',17)}</div>`
  function board(){
    return `${field}
      ${stage.rule?'<div class="sp-rule">'+icon('shield',14)+' '+stage.rule+'</div>':''}
      <h4>先打哪一张，才能赢下这局？</h4>
      <div class="sp-mine">${hand.map((c,i)=>btn('spar-'+i,`<div>
        ${p.sigil(c)}<span><small>${p.label(c)}</small><b>${el(c.element,'',18)} ${c.name}</b></span></div>
        <strong>${basics(c)}</strong><span>${c.desc}</span><em>先出这张 ${icon('next',14)}</em>`,'sp-pick',
        `style="--ink:${p.tone[c.element]}" aria-label="先出${c.name}，再出${hand[1-i]!.name}"`)).join('')}</div>
      <p class="sp-fine">借用两张牌各出一次。双方从零护盾、无蓄势和无前置元素起步，练习中不使用强化。</p>`
  }
  function analysis(s:Row){
    const score=(r:Row,i:number)=>btn('spar-'+i,`<span>${r.beats[0].move.name} ${icon('next',13)} ${r.beats[1].move.name}</span>
        <b class="${r.win?'sp-win':'sp-lose'}">${r.win?'胜':'负'}　${r.p} 比 ${r.e}</b>`,
      'sp-result',`aria-pressed="${choice===i}" aria-label="查看${r.beats[0].move.name}先手，${r.p}比${r.e}"`)
    const log=s.beats.map(({move,intent,player:a,enemy:b},i)=>{
      const line=(m:Face,t:After)=>`<div><b>${el(m.element,'',15)} ${m.name}</b><span>${['伤敌 '+t.damage,t.heal?'回复 '+t.heal:'',t.blocked?'挡下 '+t.blocked:''].filter(Boolean).map(x=>'<em>'+x+'</em>').join(' ')}</span>
        <small>${t.tags.map(x=>'<i>'+x+'</i>').join(' ')||'常规攻防'}</small></div>`
      return `<div class="sp-beat">${line(move,a)}<div><small>第 ${i+3} 拍</small>
        <span>${a.hp} 比 ${b.hp}</span></div>${line(intent,b)}</div>`
    }).join('')
    return `<div class="sp-routes">${routes.map(score).join('')}</div>
       <div class="sp-log"><div class="sp-head"><span>我方</span><span>拍末生命</span><span>敌方</span></div>${log}</div>
       <p class="sp-why"><b>${s.win?'你找到了胜着。':'试试另一种顺序。'}</b>${why}</p>`
  }
  return `<div class="sp-content">${panel}${selected?analysis(selected):board()}
    <footer>${btn('close',icon('back',15)+' 返回地图','kb-link')}
       ${selected?btn('spar-reset',icon('rewind',17)+' 再试一次','kb-link'):''}
       <span>仅练习 · 不改阵容与进度</span></footer></div>`
}

