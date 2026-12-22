// 放在 campaign.js 旁执行。通过公开操作得到复卡局面，不重排敌人手牌。
import assert from 'node:assert/strict'

globalThis.window = {}
await import('./campaign.js')
const C = window.Campaign, R = C.relay
delete globalThis.window

const level = () => 3
const profile = () => ({ campaign: {...C.initial(),cleared:30,deck:'nova'}, pool:{owned:[1,2]} })
function play(c){
 if(c==='+')return {type:'next'}
 if('abcdef'.includes(c))return {type:'swap',index:'abcdef'.indexOf(c)}
 const i='123456ABCDEF'.indexOf(c)
 assert.ok(i>=0)
 return {type:'play', index:i%6, boost:i>=6}
}
function reach(master,seed,log) {
 const b=C.challenge(profile(),25,level,seed,master)
 assert.ok(b)
 for(const c of log)assert.ok(C.act(b,play(c)).length)
 return b
}
// 第二局第三拍两张断誓可以连用，第四拍的终击仍有效。
const ordinary=reach(false,5,'52B+6D')
assert.deepEqual(ordinary.enemy.hand,['knight5','knight5','knight2','knight2'])
assert.equal(ordinary.intent,'knight5')
// 一拍评分前两位均是开道。检验第二条推演是否真的分给了断誓。
const master=reach(true,7,'4')
assert.deepEqual(master.enemy.hand,['knight5','moth2','knight3','knight3','knight5'])
assert.equal(master.intent,'knight5')

// 这条旧票据若错用新规则，第二更第三拍即终局，第四个动作失效。
const st=profile()
const old={version:1,seed:3,cleared:30,team:[1,2],deck:'nova',bonus:2,log:'R31C+R41C3+L21B3'}
const fresh=R.save(R.open(st,level,3))
assert.equal(fresh.version,2)
const prefix='R31C+R4'
const prior=R.restore(st,level,{...old,log:prefix})
const next=R.restore(st,level,{...fresh,log:prefix})
assert.equal(prior.battle.intent,'mirror1')
assert.equal(next.battle.intent,'kite5')
for (const c of old.log.slice(prefix.length)){
 if(c==='+')assert.ok(R.next(prior))
 else if(c==='L')assert.ok(R.pick(prior,0))
 else assert.ok(R.act(prior,play(c)).length)
}
assert.equal(prior.phase,'done')
assert.deepEqual(R.save(prior),old)
const archived=R.replay(st,level,old)
assert.deepEqual(archived.history.map(v=>v.winner),['player','player','enemy'])
assert.deepEqual(R.view(prior),R.view(R.restore(st,level,old)))
for(const c of '1C')assert.ok(R.act(next,play(c)).length)
assert.equal(next.phase,'result')
assert.equal(next.battle.winner,'enemy')
assert.deepEqual(R.view(R.restore(st,level,R.save(next))),R.view(next))
assert.equal(R.restore(st,level,{...old,version:2}),null)
for(const version of [0,3,undefined,'1','2',true])assert.equal(R.restore(st,level,{...old,version}),null)

// 隐藏牌替换后，已公开的首拍和随后一拍敌方决策都不变。
let checks=0
for(const [b,command] of [[reach(false,5,'52B+6'),'D'],[reach(true,7,''),'4'],[R.restore(st,level,{...fresh,log:'R31C+R'}).battle,'4']]){
 const a=play(command), real=structuredClone(b)
 C.act(real,a)
 for(let i=0;i<b.player.hand.length;i++){
  if(i===a.index)continue
  const other=structuredClone(b), s=other.player
  ;[s.hand[i],s.pile[0]]=[s.pile[0],s.hand[i]]
  s.pile.reverse()
  other.seed^=0xcafe
  const events=C.act(other,a)
  assert.ok(events.length)
  assert.deepEqual(other.enemy,real.enemy)
  assert.equal(other.intent,real.intent)
  checks++
 }
}
console.log('敌方判断通过 · 双断誓、开道候选、巡夜两代票据续玩与回放、'+checks+' 次暗牌互换')
