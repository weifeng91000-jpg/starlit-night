// Campaign hands, inventories and saved battles remain private during encores.
import test from 'node:test'
import assert from 'node:assert/strict'
globalThis.window={}
for(const name of ['archive','campaign','summon'])await import('./'+name+'.js')
const {Archive:A,Campaign:C,Pool}=window
delete globalThis.window
const D=C.duets,E=C.encore
const s=A.read(JSON.stringify({v:2,pool:{...Pool.initial(),owned:[1,2,3]},
  campaign:{...C.initial(),cleared:5}})).state
const lineOf=(m)=>({id:m.move.id,boost:m.boost})
function pending(){
  // A real active deal is also a guard against accidentally sharing the lesson's hand.
  C.challenge(s,4,()=>2,11)
  assert.ok(s.campaign.battle)
}
const solutions={
  120:['h13',4,3,2],121:['pair12',3,12,9],
  130:['h32',3,1,0],131:['pair13',4,1,0],
  230:['h22',4,16,15],231:['pair23',3,1,0],
}
test('Six encores · 36 plans, one solution each, one ticket per lesson',()=>{
  pending()
  const table=structuredClone(s.campaign),tickets=s.pool.tickets
  for(const pair of D.ids){
    assert.deepEqual(E.list(s,pair),[])
    assert.equal(E.replay(s,pair*10),null)
    D.remember(s,pair,D.crew(pair)[0])
    assert.equal(E.list(s,pair).length,2)
    for(const {code} of E.list(s,pair)){
      const copy=structuredClone(s),runs=[],wins=[],foes=new Set()
      const first=E.replay(s,code).seat
      assert.equal(first.turn,3)
      assert.equal(first.choices.length,4)
      assert.equal(first.player.energy,3)
      assert.ok(!('hand' in first)&&!('pile' in first.enemy))
      assert.equal(E.settle(s,code,[]),null)
      for (const a of first.choices) {
        const m=lineOf(a)
        const second=E.replay(s,code,[m]).seat
        assert.equal(second.turn,4)
        assert.equal(a.result.player.hp,second.player.hp)
        foes.add(second.intent.id)
        assert.equal(E.settle(s,code,[m]),null)
        assert.equal(E.settle(s,code,[m,m]),null)
        assert.equal(E.replay(s,code,[{...m,boost:true},{...lineOf(second.choices[0]),boost:true}]),null)
        for(const b of second.choices){
          const line=[m,lineOf(b)]
          const outcome=E.replay(s,code,line)
          assert.deepEqual(outcome.log[1].result,b.result)
          assert.equal(outcome.win,b.result.winner==='player')
          assert.equal(outcome.complete,true)
          runs.push(outcome)
          if(outcome.win){
            const [lead,turn,my,their]=solutions[code]
            assert.deepEqual([m.id,a.boost?3:b.boost?4:0,b.result.player.hp,b.result.enemy.hp],[lead,turn,my,their])
            wins.push(line)
          }else assert.equal(E.settle(s,code,line).first,false)
        }
      }
      assert.equal(runs.length,6)
      assert.equal(wins.length,1)
      if(code===121||code===231)assert.ok(foes.size>1)
      assert.deepEqual(copy,s)
      assert.equal(E.settle(s,code,wins[0]).first,true)
      assert.equal(E.settle(s,code,wins[0]).first,false)
      const restored=A.read(A.pack(s)).state
      assert.deepEqual(restored,s)
      assert.equal(E.settle(restored,code,wins[0]).first,false)
      assert.equal(E.list(restored,pair).find(t=>t.code===code).claimed,true)
      assert.deepEqual(table,s.campaign)
    }
  }
  assert.equal(s.pool.tickets,tickets+6)
})
test('Reject invented encores and invalid lines without touching the save',()=>{
  const before=structuredClone(s)
  for(const encores of [{},null,[120,120],[120,'121'],[0],[false],[120.1],[123],[120,121,130,131,230,231,232]]){
    assert.throws(()=>A.read(JSON.stringify({...s,encores})))
  }
  assert.throws(()=>A.pack({...s,encores:[120],chords:[]}))
  for(const bad of [{},false,[{}],[{id:'h13',boost:'true'}],[null],[{id:'h21',boost:false}],[1,2,3]]){
    assert.equal(E.settle(s,120,bad),null)
  }
  assert.equal(E.settle(s,999,[]),null)
  assert.deepEqual(before,s)
})

