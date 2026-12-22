import assert from 'node:assert/strict'
import { compete } from './tests/engine/marks.mjs'
import { studioScenes } from './stage/shoot.js'
globalThis.window={}
for(const name of ['campaign','summon','archive','runtime'])await import('./'+name+'.js')
const {Campaign:C,Pool,Archive:A}=window
delete globalThis.window
const K=C.keepsake,M=C.marks
const st=()=>A.read(JSON.stringify({v:2,campaign:C.initial(),pool:{...Pool.initial(),owned:[1,2,3]}})).state
let state=st()
const old=structuredClone(state)
let verified=0
const restore=s=>{
  const raw=A.pack(s),copy=A.read(raw).state
  assert.deepEqual(s,copy)
  copy.campaign=C.normalize(copy.campaign,copy.pool.owned,copy)
  assert.equal(A.pack(copy),raw)
  return copy
}
assert.equal(K.describe(old.campaign,0),null)
assert.equal(K.describe(old.campaign,7),null)
assert.equal(K.respond(old.campaign,1,1),false)
assert(!M.goal(0)&&!M.goal(31))
assert.deepEqual(restore(old),state)
for(let n=1;n<=30;n++){
  const ch=Math.ceil(n/5)
  const b=compete(C,state,n)
  const report=C.review(b)
  const notes=structuredClone(report)
  const award=M.read(n,report)
  assert.equal(award.done,true,n+' '+award.title)
  assert.equal(b.winner,'player')
  assert.equal(M.read(n,report.slice(0,award.at)).done,false)
  assert.equal(M.read(n,report.slice(0,award.at+1)).done,true)
  assert.equal(M.read(n,[{...report[0],master:true}]),null)
  assert.equal(M.read(n,[{...report[0],light:['test']}]),null)
  assert.equal(M.read(n,[{...report[0],tier:'crown'}]),null)
  assert.equal(M.read(n,[{...report[0],stageId:n%30+1}]),null)
  assert.deepEqual(report,notes)
  const unsupported=structuredClone(state)
  delete unsupported.campaign.battle.trace
  const early=C.finish(unsupported.campaign)
  assert(early.first&&!early.seal)
  const p=state.campaign
  assert(!K.describe(p,ch).open)
  const receipt=C.finish(p)
  assert(receipt.first&&receipt.seal===n)
  assert.equal(receipt.tickets,early.tickets)
  assert.equal(C.finish(p),null)
  assert.equal(p.seals.length,n)
  const after=K.describe(p,ch)
  assert.equal(after.count,(n-1)%5+1)
  assert.equal(after.open,n%5===0)
  if(after.open){
    assert(after.complete)
    assert(!K.respond(p,ch,0)&&!K.respond(p,ch,'1')&&!K.respond(p,ch,3))
    assert(K.respond(p,ch,2)&&!K.respond(p,ch,2))
    assert(K.respond(p,ch,1)&&!K.respond(p,ch,1))
    assert.equal(K.describe(p,ch).last,1)
  }
  state=restore(state)
  const duplicate=structuredClone(state)
  compete(C,duplicate,n)
  const repeat=C.finish(duplicate.campaign)
  assert(repeat.win&&!repeat.first&&!repeat.seal)
  assert.deepEqual(duplicate.campaign.seals,p.seals)
  verified+=report.length
}
assert.equal(state.campaign.notes.length,12)
assert.deepEqual(old,st())
const incomplete=structuredClone(state)
incomplete.campaign.seals=[2,4,5,11,13,16,18,19]
delete incomplete.campaign.notes
const places=K.all(incomplete.campaign)
assert.deepEqual(places.filter(x=>x.open).map(x=>x.garden),[4,7])
const scenes=studioScenes(places)
assert.equal(scenes.length,9)
assert.deepEqual(scenes.filter(s=>!s.locked).map(s=>s.id),[1,2,3,4,7])
assert(!K.respond(incomplete.campaign,3,1)&&K.respond(incomplete.campaign,4,1))
assert.deepEqual(restore(incomplete),incomplete)
for(const change of [
 {notes:[11,11]},{notes:[31]},{notes:[0]},{notes:[13]},{notes:[42,43]},
 {notes:[11.1]},{notes:['11']},{notes:null},{notes:[11],seals:[1,5]},
 {seals:['1']},{seals:[1,1,1]},{seals:[31]},{seals:[0]},{cleared:18},{seals:{}},{seals:null},
]){
 const malformed=structuredClone(incomplete)
 Object.assign(malformed.campaign,change)
 assert.throws(()=>A.pack(malformed),/远征/)
 const fixed=C.normalize(malformed.campaign,malformed.pool.owned,malformed)
 assert(K.valid(fixed))
}
const loss=st(),bad=compete(C,loss,1)
// Replay of a completed hand must not grant anything to a stale sequence.
loss.campaign.sequence++
assert.equal(C.finish(loss.campaign),null)
assert(!loss.campaign.seals)
assert.equal(bad.phase,'done')
const passing=st()
const match=C.challenge(passing,1,()=>1,3497967131)
for(const index of [2,0,3])C.act(match,{type:'play',index})
C.act(match,{type:'pass'});C.act(match,{type:'next'});C.act(match,{type:'pass'})
assert.equal(C.finish(passing.campaign).win,false)
assert(!passing.campaign.seals)
console.log('30 关星印、'+verified+' 拍、12 种题词、6 处留影、旧档兼容和 16 类异常均通过。')
