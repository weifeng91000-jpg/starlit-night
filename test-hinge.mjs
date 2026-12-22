// Each available suggestion can be independently reconstructed from a play's
// public frame. Exercise the real resolver and assert that the board never moves.
import assert from 'node:assert/strict'
globalThis.window={}
await import('./campaign.js')
await import('./runtime.js')
const {Campaign:C,StarRuntime:{chronicle:K}}=window
delete globalThis.window
const tide=C.deckCards('tide',{}), side={last:'月',charge:0,energy:3,maxHp:26,shield:2}
const table={stageId:32,tier:'spar',round:2,turn:4,
  player:{...side,hp:4},enemy:{...side,hp:6},
  hand:[tide[3],C.heroCards(6,{})[3],tide[1]],intent:C.heroCards(5,{})[0],index:2,boost:true}
const seen=new Set()
const example=C.rehearse(table,2,true)
assert.deepEqual([example.player.hp,example.enemy.hp,example.winner],[8,1,'player'])
const force=C.rehearse(table,1,true)
assert.deepEqual([force.player.hp,force.enemy.hp,force.player.shield,force.enemy.shield,force.winner],[0,0,0,4,'enemy'])
assert.equal(K.hinge([],true,C.rehearse),null)
assert.equal(K.hinge([table],true,C.rehearse).kind,'held')
assert.equal(K.hinge([{...table,index:1}],false,C.rehearse).index,2)
assert.equal(K.hinge([{...table,index:1}],true,C.rehearse),null)
const early={...table,round:1,hand:[tide[1]],index:0}
assert.equal(K.hinge([early],true,C.rehearse),null)
assert.equal(K.hinge([early,{...early,round:2}],true,C.rehearse).kind,'energy')
const before=structuredClone(table)
const at=K.hinge([table],true,C.rehearse)
const panel=K.open(table,at.position,1,C.rehearse,{
  button:(id,t)=>'<'+id+'>'+t,colors:{},mark:()=>'',icon:()=>'',stats:()=>'',art:()=>''
})
panel.select(String(at.index))
if(at.boost!==table.boost)panel.select('boost')
assert.match(panel.render(),/本局负/)
panel.select('actual')
assert.doesNotMatch(panel.render(),/本局负/)
assert.deepEqual(table,before)

// 让局没有出牌帧。此前一拍有其他赢法，也不能把对方让出的局判成我方失利。
const st = { campaign: { ...C.initial(), cleared: 30 }, pool: { owned: [1, 2] } }
const ticket = { version: 1, captain: 1, tier: 'draft', team: [1, 2], deck: 'dawn', cleared: 30 }
for (const [seed, picks, prefix, rest, reason, round] of [
  [31, '10011002', '45', '+11+11', '敌方让局', 3],
  [264, '02010201', '64-', '+11', '我方让局', 2],
]) {
  const load = log => C.rival.restore(st, { ...ticket, seed, pool: seed * 3, picks, log }).battle
  const passed = load(prefix)
  assert.equal(passed.reason, reason)
  const first = C.review(passed)
  assert.equal(first.length, 2)
  const last = first.at(-1)
  assert.equal(C.rehearse(last, last.index, last.boost).winner, null)
  assert.ok(last.hand.some((_, i) => C.rehearse(last, i).winner === 'player'))
  assert.equal(K.hinge(first, false, C.rehearse), null)
  assert.equal(K.hinge(first, true, C.rehearse), null)
  assert.equal(C.closingReview(first), null)
  const game = load(prefix + rest)
  assert.equal(game.winner, 'enemy')
  const records = C.review(game), h = K.hinge(records, false, C.rehearse)
  assert.equal(h.round, round)
  assert.equal(records[h.position].round, round)
  if (seed === 31) assert.deepEqual([h.kind, h.turn, h.position], ['save', 2, 5])
  // 整局首拍让出也不生成隐含的胜负帧，不能将上一局的最后出牌误当成败因。
  const surrendered = load(prefix + (seed === 31 ? '+-+-' : '+-'))
  assert.equal(surrendered.winner, 'enemy')
  assert.deepEqual(C.review(surrendered), first)
}
let total=0, count=0
for(let i=0;i<112;i++){
  const spar=i%2===0
  const p={...C.initial(),cleared:30,team:i%3===0?[1,3]:[2,4],deck:i%4===0?'tide':'dawn'}
  const simulated={campaign:p,pool:{owned:[1,2,3,4]}}
  const mode=i%4
  const duel=mode<2?C.rival.open(simulated,1+Math.floor(i/2)%8,spar?'spar':'crown',i+1):null
  const b=duel?.battle||C.challenge(simulated,mode===2?(i%30+1):((i%6+1)*5),()=>3,i+1,mode===3)
  assert.ok(b)
  const decided=new Map()
  while(b.phase!=='done'){
    const a=b.phase==='round'?{type:'next'}:i%5<2?C.hint(b):{
      type:'play',index:(i+b.turn)%b.player.hand.length,boost:b.player.energy===3&&i%3!==0}
    const events=duel?C.rival.act(duel,a):C.act(b,a)
    assert.ok(events.length)
    const winner=events.find(e=>e.type==='round')?.winner
    if(winner&&!events.some(e=>e.type==='pass'))decided.set(b.round,winner)
  }
  const snapshot=structuredClone(b)
  const all=C.review(b)
  const copy=structuredClone(all)
  const h=K.hinge(all,b.winner==='player',C.rehearse)
  total++
  if(h){
    assert.equal(decided.get(h.round),b.winner)
    const f=all[h.position]
    assert.equal(f.round,h.round)
    assert.equal(f.turn,h.turn)
    assert.ok(f.hand[h.index])
    assert.ok(h.index!==f.index||f.boost!==h.boost)
    assert.ok(!h.boost||f.player.energy===3)
    const actual=C.rehearse(f,f.index,f.boost),played=C.rehearse(f,h.index,h.boost)
    const delta=r=>r.player.hp-r.enemy.hp
    const pair=[actual.winner,played.winner]
    switch(h.kind){
      case 'win':
        assert.notEqual(actual.winner,'player')
        assert.equal(played.winner,'player')
        break
      case 'held':
        assert.deepEqual(pair,['player','enemy'])
        break
      case 'save':
        assert.deepEqual(pair,['enemy',null])
        assert.ok(played.player.hp>0)
        break
      case 'lead':
        assert.deepEqual(pair,[null,null])
        assert.ok(delta(played)-delta(actual)>=5)
        break
      case 'energy':
        assert.deepEqual(pair,['player','player'])
        assert.ok(played.player.energy>actual.player.energy)
        break
      default:assert.fail('未知试算类型')
    }
    seen.add(h.kind)
    count++
  }
  assert.deepEqual(copy,all)
  assert.deepEqual(snapshot,b)
}
assert.ok(count>55)
console.log('实机涌泉胜局、同拍穿盾反例及 '+total+' 场赛后试算通过，'+count+' 例可比较。',...seen)

