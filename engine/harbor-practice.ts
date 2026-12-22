import lessons from '../lessons.json'
import type {Harbor} from './harbor'
import type {Painter} from './seaboard'

/** These are prefixes of legal games, replayed from the initial seed. Never
 * receive or store a reference to the player's inventory or their live match. */
export type Lesson=typeof lessons[number]
type Port=Pick<Painter,'button'|'name'|'icon'>
type RecordOfPlay='试算通过'|'独立解出'
export function drills(h:Harbor,{button:btn,name,icon}:Port) {
  const solved=new Map<number,RecordOfPlay>()
  const count=()=>solved.size+' / '+lessons.length
  function attempt(n:number){
    const item=lessons.find(v=>v.n===n)
    if(!item)return null
    const team=item.team.slice()
    const state={pool:{owned:team.slice(),tickets:0},xp:{},bonds:{},
      campaign:{cleared:h.routes[n-1]!.gate,team,deck:item.deck}}
    const run=h.enter(state,n,item.seed)
    if(!run)return null
    for(const c of item.line){
      const step=run.play(state,Number(c)%4,Number(c)<4?0:1)
      if(!step||step.prize)return null
    }
    return {state,run,item,preview:false}
  }
  function finish(n:number,helped:boolean) {
    if(!helped||!solved.has(n))solved.set(n,helped?'试算通过':'独立解出')
  }
  function list() {
    return '<p>守港最后一拍。借用给定的两位伙伴，选一张牌和一条路。八个选择，只有一种赢法。练习不发奖励，正式战斗可以随时继续。</p>'+
      '<div class="qt-lessons">'+lessons.map(o=>{
        const score=solved.get(o.n)
        return btn('qlearn-'+o.n,
          '<em>0'+o.n+'</em><span><b>'+o.title+'</b><small>'+o.team.map(name).join(' / ')+'</small></span>'+
          (score?'<strong>'+icon('check',13)+score+'</strong>':icon('next',17)),'qt-lesson')
      }).join('')+'</div><p>本次远征中已解出 '+count()+'。可以重复挑战，也可点提示栏开启试算。</p>'
  }
  function prompt(o:Lesson,preview:boolean){
    return '<div class="qt-help"><h3>'+o.title+'</h3><p>'+o.clue+'</p>'+
      '<p>本题只有一次出牌机会。先看对手意图，记得检查各塔的护盾、蓄势和上一张牌的元素。双方都出完牌后，先比亮塔座数，再比总灯火与余盾。</p>'+
      (preview?'<p>已开启试算。重试本题可以重新独立作答。</p>':'<p>开启试算可提前看到两个落点的结果，本题记作「试算通过」。</p>')+
      '<div class="ft-choices">'+btn('qschool','换一道题','ft-action')+
      btn(preview?'close':'qreveal',preview?'继续':'开启试算','ft-action ft-gold')+'</div></div>'
  }
  function next(o:Lesson){
    const tail=lessons.slice(o.n).concat(lessons.slice(0,o.n-1))
    return tail.find(t=>!solved.has(t.n))?.n
  }
  return {attempt,finish,list,prompt,count,next}
}
export type Rehearsal=NonNullable<ReturnType<ReturnType<typeof drills>['attempt']>>

