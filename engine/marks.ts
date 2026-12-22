import type { Frame, After } from './trace'
import type { Element } from './contracts'
import { ENERGY_MAX } from './energy'

// One optional condition per regular encounter. Read actual public resolutions,
// including overheal, pierce, direct damage and reflection. Never read a tooltip,
// shuffled queue, campaign level or unplayed card to award a seal.
type Outcome={player:After;enemy:After;winner:'player'|'enemy'|null}
type Replay=(f:Frame,index:number,boost:boolean)=>Outcome|null
type ColorChart=Record<Element,readonly Element[]>
type Step={f:Frame;out:Outcome;x:Element;counter:boolean;link:boolean}
type Metric=(a:Step[])=>number
const count=(ok:(s:Step)=>unknown):Metric=>rows=>rows.filter(ok).length
const total=(fn:(s:Step)=>number):Metric=>rows=>rows.reduce((v,s)=>v+fn(s),0)
const peak=(fn:(s:Step)=>number):Metric=>rows=>rows.reduce((v,s)=>Math.max(v,fn(s)),0)
const dropped=(r:Outcome)=>r.player.hp>0&&r.enemy.hp===0
const metrics={
  counter:count(s=>s.counter),
  guard:peak(s=>s.out.player.blocked),
  heal:total(s=>s.out.player.heal),
  boost:count(s=>s.out.player.spent),
  rush:count(s=>s.f.turn<=3&&dropped(s.out)),
  charged:count(s=>s.f.player.charge>0),
  prepared:count(s=>s.f.player.charge>0&&s.out.player.spent),
  pierce:count(({out:{player:p,enemy:e}})=>p.pierce&&p.attack>0&&e.shield>0),
  spectrum(rows:Step[]){
    let best=0
    for(let i=0;i<rows.length;i++){
      const seen=new Set<Element>()
      for(const row of rows.slice(i)){
        if(row.f.round!==rows[i]!.f.round||seen.has(row.x))break
        seen.add(row.x)
      }
      best=Math.max(best,seen.size)
    }
    return best
  },
  release:(rows:Step[])=>rows.filter(({out},i)=>{
    const prev=rows[i-1]
    return prev&&prev.f.player.energy===ENERGY_MAX&&!prev.out.player.spent&&out.player.spent
  }).length,
  combo:count(s=>s.counter&&s.link),
  finish:count(s=>s.counter&&dropped(s.out)),
  clean:count(s=>s.out.player.blocked>0&&s.out.enemy.damage===0),
  charge:total(s=>s.f.player.charge),
  hit:peak(s=>s.f.enemy.hp+s.out.enemy.heal-s.out.enemy.hp),
  loaded:count(s=>s.f.player.energy===ENERGY_MAX&&s.counter&&s.out.enemy.spent),
  links:count(s=>s.link),
  suppress:count(s=>s.out.enemy.spent&&s.counter),
  colors:(rows:Step[])=>new Set(rows.map(s=>s.x)).size,
  blocked:total(s=>s.out.player.blocked),
  clutch:count(s=>s.f.player.hp<=8&&s.out.winner==='player'&&s.out.player.hp>0),
  healthy:peak(s=>s.out.winner==='player'?s.out.player.hp:0),
} satisfies Record<string,Metric>

type Goal=readonly [key:keyof typeof metrics,aim:number,title:string,tip:string]
const goals:readonly Goal[]=[
  ['counter',3,'克制敌牌 3 次','看敌方亮出的元素，找有「克制」标记的手牌。水克火和光，遇到这两种都能选璃歌。'],
  ['guard',5,'单拍挡下 5 点伤害','用踏月回身或珍珠水幕接重击。只算护盾实际挡下的伤害，遇到穿盾先保留。'],
  ['heal',7,'累计回复 7 点生命','带上璃歌。先掉血再接水牌，换元素能多回 3 点。溢出的治疗和局间回满都不计。'],
  ['boost',2,'强化出牌 2 次','星能攒到 3 点后，选牌再点「强化」。相邻两张换元素，能更快回满。'],
  ['rush',1,'前三拍击倒并存活','任一局在第 3 拍结束前让蛾后生命归零，自己还要活着。试试先蓄势，再让紫弦接月。'],
  ['charged',2,'带着蓄势出牌 2 次','用有蓄势的牌起手，下一拍接攻击。接风连携也能蓄势，局末没能用掉的不计。'],
  ['pierce',2,'有效穿盾 2 次','在敌方有盾或正加盾时打出穿盾攻击。可以带紫弦，先出异色再接月。'],
  ['spectrum',3,'同局连出 3 种元素','同一局连出三张元素各不相同的牌。例如水、月、火。用战术牌补足第三种元素。'],
  ['release',1,'留满星能，下张再强化','拍初星能已满，先普通出一张，下一张再点强化。允许跨局，换牌不会打断。'],
  ['combo',2,'同拍克制并连携 2 次','先换元素触发连携，再看这一张是否同时克制敌牌。可带紫弦和绯雪交替出月、风。'],
  ['finish',1,'用克制牌击倒并存活','任一局在击倒敌人的这一拍克制对方，同时我方生命大于零。盯住敌方残血时的意图。'],
  ['clean',1,'靠格挡无伤接招 1 次','挡下整次攻击，并且没吃到反伤。看到敌方蓄势的小招就架盾，别等重击落下。'],
  ['charge',5,'累计消耗 5 点蓄势','先打蓄势牌，下一拍自动消耗。留在局末的蓄势不算。紫弦的听风引弦一次就能攒 3 点。'],
  ['hit',16,'单拍打掉 16 点生命','敌方血量足够时发力。用蓄势、连携和强化叠加，击倒时超出对方生命的伤害不计。'],
  ['loaded',1,'满星能时克制敌方强化','在双方都已有 3 点星能的一拍克制敌牌。自己不必花星能。先攒满，等对方亮出强化意图。'],
  ['links',4,'触发 4 次连携','同一局的相邻两张牌换元素。可把一张异色战术牌留在两张月牌之间。'],
  ['pierce',3,'有效穿盾 3 次','穿盾要打到实际有盾的敌人。把紫弦的月牌隔开使用，绯雪的穿盾招式也能补足次数。'],
  ['suppress',2,'克制敌方强化 2 次','看敌方星能，不必等自己满能。把克制牌留给带 ✦ 标记的敌方意图。'],
  ['prepared',1,'带着蓄势强化出牌','先用听风引弦或风连携蓄势。下一拍同时有蓄势和 3 点星能，点「强化」再出牌。'],
  ['colors',4,'全场打出 4 种元素','不同局可以累积。试试紫弦、璃歌搭配整套逐猎，水、月、风、光、火五色齐全。'],
  ['clean',2,'靠格挡无伤接招 2 次','看到低攻击就用盾吃下这一拍。反伤也算受伤，用穿盾避免敌方反击。'],
  ['blocked',26,'累计格挡 26 点','多带盾牌，换元素接光能额外加 3 盾。没被打掉的余盾和穿盾伤害都不计。'],
  ['hit',16,'单拍打掉 16 点生命','先蓄势，再用带穿盾的月连携破局。打在护盾上和超过敌方剩余生命的部分不计。'],
  ['clutch',1,'低血反击赢下一局','出牌前我方生命不超过 8。本拍打完仍存活并直接赢局。治疗、反伤、末拍守住领先都可以。'],
  ['guard',8,'单拍挡下 8 点伤害','留盾给对方的重击，碰到穿盾就换一拍。光连携和光强化都能叠在基础盾上。'],
  ['links',5,'触发 5 次连携','善用换牌，同一局交替出不同元素。尽量避免只剩同色手牌，隔局第一张不算连携。'],
  ['charge',7,'累计消耗 7 点蓄势','绯雪的风连携可以再加蓄势。把蓄势招式放前面，确保能接上下一张。'],
  ['healthy',8,'赢下一局时还剩 8 点生命','靠出牌赢局才算。让璃歌接水连携，或用穿盾绕开龙鳞的反伤。'],
  ['boost',3,'强化出牌 3 次','强化后换色能立刻回 2 星能。下一局会保留星能，别把第一次强化留到决胜局。'],
  ['combo',3,'同拍克制并连携 3 次','留两三种元素应对古龙变招。先看此牌是否克制，再看它和我方上一张是否异色。'],
]
function goal(stage:number){
  const g=Number.isInteger(stage)?goals[stage-1]:null
  return g?{stage,key:g[0],aim:g[1],title:g[2],tip:g[3]}:null
}
export type SealGoal=NonNullable<ReturnType<typeof goal>>
export function createMarks(strong:ColorChart,rehearse:Replay){
  function read(stage:number,frames:Frame[]){
    const g=goal(stage)
    if(!g)return null
    const rows:Step[]=[]
    const measure=metrics[g.key]
    let value=0,at=-1
    for(const [i,f] of frames.entries()){
      if(f.stageId!==stage||f.master||f.light||f.tier)return null
      const out=rehearse(f,f.index,f.boost)
      if(!out)return null
      const x=f.hand[f.index]!.element
      rows.push({f,out,x,counter:strong[x].includes(f.intent.element),link:!!f.player.last&&f.player.last!==x})
      if(value<g.aim){
        value=measure(rows)
        if(value>=g.aim)at=i
      }
    }
    value=measure(rows)
    return {...g,value,done:value>=g.aim,at}
  }
  return Object.freeze({goal,read})
}
export type SealStatus=NonNullable<ReturnType<ReturnType<typeof createMarks>['read']>>
