// Legal, reproducible counterproposals with zero access to hidden cards.
import assert from 'node:assert/strict'
globalThis.window = {}
await import('./runtime.js')
await import('./campaign.js')
const {Campaign:C,StarRuntime:{council,atelier}}=window
delete globalThis.window

const full=[7,1,8,2,3,4,6,5]
const levels=id=>id===1?4:id===2?2:1
const start=(cleared,owned)=>({
  campaign:{...C.initial(),cleared,team:[2,1]},pool:{owned,copies:{}},
  trained:{5:1},endings:{39:{id:3,venue:38}},bonds:{1:16,2:12},
})
const count={consultations:0,pins:0,frames:0,changes:0,unmodified:0,master:0}
for(const stage of [...C.stages,...C.masters])for(const owned of [[1,2],[1,2,3],full]){
  const s=start(stage.id-(stage.master?0:1),owned), p=s.campaign
  if(p.cleared>=5)assert.equal(C.equip(s,2,'vow'),true)
  if(p.cleared>=10)assert.equal(C.equipDeck(p,'dawn',C.weave.make('dawn',2,'wing',2,p.cleared)),true)
  if(owned===full&&p.cleared>=5)assert.equal(C.equipReserve(s,5),true)
  if(owned.length===3)assert.equal(C.equipRelic(s,38),true)
  const b=C.challenge(s,stage.id,levels,9811,!!stage.master)
  assert.ok(b)
  assert.equal(council.consider(C,p,owned,stage,levels),null)
  while(b.phase!=='done')C.act(b,b.phase==='round'?{type:'next'}:{type:'play',index:0})
  const frames=C.review(b)
  assert.ok(frames.length)
  C.finish(p)
  const initial=structuredClone(s), snap=structuredClone(frames)
  const oldRandom=Math.random
  Math.random=()=>{throw Error('consultation must not advance any RNG')}
  const session=council.consider(C,p,owned,stage,levels,owned.length===2?[]:frames)
  assert.ok(session)
  count.consultations++
  const kits=session.select(0).kits
  assert.equal(kits.length,C.decks.filter(d=>d.unlock<=p.cleared).length+Number(!!p.mix))
  for(const [index,d] of kits.entries()){
    const plan=session.select(3,index)
    assert.deepEqual(plan.after.set.team,p.team)
    assert.deepEqual(plan.after.set.mix,d.mix)
    assert.equal(plan.after.set.deck,d.deck)
  }
  for(let mask=0;mask<4;mask++) {
    const {after:A,before:B,current,suggested,enemy,exchange,unchanged}=session.select(mask)
    assert.deepEqual(s,initial)
    assert.deepEqual(frames,snap)
    assert.deepEqual(B.set.team,[2,1])
    assert.deepEqual(B.set.mix,p.mix)
    const t=A.set.team
    assert.equal(t.length,2)
    assert.notEqual(t[0],t[1])
    assert.ok(t.every(h=>owned.includes(h)&&p.reserve!==h))
    if(mask&1)assert.equal(t[0],2)
    if(mask&2)assert.equal(t[1],1)
    for(const [plan,stats] of [[A,suggested],[B,current]]){
      assert.equal(plan.cards.length,14)
      assert.equal(new Set(plan.cards.map(m=>m.id)).size,14)
      assert.equal(stats.shield,C.bonus(plan.set.team,levels))
      const n=plan.cards.filter(c=>C.strong[c.element].includes(enemy.element)).length
      assert.equal(stats.odds,Math.round(100*atelier.opening(14,n)))
      assert.equal(stats.pierce,plan.cards.filter(c=>c.pierce).length)
      assert.equal(stats.heal,plan.cards.filter(c=>c.heal).length)
    }
    if(exchange) {
      const {frame:f,original:o,next}=exchange
      const play=m=>C.rehearse({...f,hand:[m.c]},0,m.boost)
      assert.deepEqual(play(next),next.r)
      assert.ok(A.cards.some(c=>c.id===next.c.id))
      if(o) {
        assert.deepEqual(play(o),o.r)
        assert.equal(f.hand[f.index].id,o.c.id)
        assert.equal(o.boost,next.boost)
        count.frames++
      }
    }
    count.pins++
    if(unchanged){count.unmodified++;continue}
    assert.equal(session.apply(B.set,A.set),true)
    assert.equal(session.apply(B.set,A.set),false)
    assert.equal(p.relic,initial.campaign.relic)
    assert.equal(p.reserve,initial.campaign.reserve)
    assert.deepEqual(p.tactics,initial.campaign.tactics)
    assert.deepEqual(C.normalize(p,owned,s),p)
    const copy=structuredClone(s)
    const actual=C.challenge(copy,stage.id,levels,9812,!!stage.master)
    assert.ok(actual)
    assert.deepEqual(actual.player.hand.concat(actual.player.pile).sort(),A.cards.map(c=>c.id).sort())
    if(stage.master)count.master++
    assert.ok(session.apply(A.set,B.set))
    assert.deepEqual(s,initial)
    count.changes++
  }
  Math.random=oldRandom
}
assert.ok(count.frames>100 && count.changes>100 && count.master>10)
const n=start(11,full)
assert.equal(council.consider(C,n.campaign,full,C.stages[12],levels),null)
assert.equal(council.consider(C,n.campaign,full,C.masters[2],levels),null)
console.log('配队推演覆盖普通和传奇、两人固定到八人收齐、四种锁位、复盘试算和原样撤销',count)

