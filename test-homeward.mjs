// Six genuine triggers, two replies each, import and replay, four concurrent modes.
// Runs in memory. Neither application storage nor the user's saved games are opened.
import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
globalThis.window={}
for (const part of ['campaign','runtime','archive','summon','rehearsal'])await import('./'+part+'.js')
const {Campaign:C,Archive:A,StarRuntime:R,Pool:P,StarPreview:S}=window
const {homeward:H}=C
delete globalThis.window
const counters={saved:0,reacted:0,used:0,rejected:0,branches:0}
const fresh=(cleared=30)=>A.read(JSON.stringify({v:2,campaign:{...C.initial(),cleared},xp:{1:200,2:200,3:200},
  pool:{...P.initial(),owned:[1,2,3,4,5,6,7,8]}})).state
const copy=structuredClone
const all=[11,12,21,22,31,32]
function restore(s){
  const a=A.read(A.pack(s))
  assert.deepEqual(a.state,s)
  assert.deepEqual(a.warnings,[])
  assert.deepEqual(C.normalize(a.state.campaign,a.state.pool.owned,a.state),a.state.campaign)
  counters.saved++
  return a.state
}
function deny(st,change){
  const test=copy(st)
  change(test)
  assert.throws(()=>A.read(JSON.stringify(test)))
  assert.throws(()=>A.pack(test))
  counters.rejected++
}
function verify(f,code){
  const out=C.rehearse(f,f.index,f.boost),c=f.hand[f.index]
  assert.equal(c.hero,Math.floor(code/10))
  assert.ok({
    11:f.player.last&&f.player.last!=='月'&&f.player.charge>0,
    12:out.player.blocked>=3,
    21:out.player.heal>=3&&out.player.damage>0,
    22:c.shield>0&&out.player.blocked>=4,
    31:out.winner==='player',32:c.riposte>0&&f.intent.shield>0,
  }[code])
  counters.reacted++
}
function close(st){
  const frames=C.review(st.campaign.battle),receipt=C.finish(st.campaign)
  const before=copy(st)
  assert.equal(C.finish(st.campaign),null)
  assert.deepEqual(H.collect(st,{...receipt,win:false},frames),[])
  assert.deepEqual(H.collect(st,receipt,frames.map(f=>({...f,tier:'spar'}))),[])
  assert.deepEqual(H.collect(st,receipt,frames.map(f=>({...f,light:[1]}))),[])
  assert.deepEqual(st,before)
  const codes=H.collect(st,receipt,frames)
  const after=copy(st)
  assert.deepEqual(H.collect(st,receipt,frames),[])
  assert.deepEqual(st,after)
  for(const code of codes){
    assert(!H.list(before).some(s=>s.code===code&&s.open))
    const row=H.list(st).find(s=>s.code===code)
    const f=frames.find(f=>f.turn===row.beat.turn&&f.round===row.beat.round)
    assert.equal(row.beat.move,f.hand[f.index].id)
    assert.equal(row.beat.name,f.hand[f.index].name)
    assert.equal(row.beat.stage,receipt.stageId)
    assert(row.open&&!row.read)
    verify(f,code)
  }
  return {receipt,codes}
}
for(const [key,path,expected] of [['recruit','513+3132',[11,21]],['climax','C43',[]],['climax','C4C',[22,21,12,11]]]){
  const s=fresh(0);s.pool=P.initial()
  assert(S.prepare(C,s,key,2))
  for(const k of path)assert(C.act(s.campaign.battle,k==='+'?{type:'next'}:{type:'play',index:k==='C'?2:Number(k)-1,boost:k==='C'}).length)
  const {codes}=close(s)
  assert.deepEqual(codes,expected)
  if(key==='recruit'){
    assert(H.list(s,2)[1].gate)
    const pre=copy(s)
    pre.campaign.cleared=2
    delete pre.homeward
    assert(H.list(pre).every(z=>!!z.gate))
    assert(H.answer(s,21,1)?.first)
    assert(!H.list(s,2)[1].gate)
    assert(H.list(s,1)[1].gate)
    deny(s,t=>{t.campaign.cleared=2})
  }
  restore(s)
}
let s=fresh()
for (const {hero,key,code} of H.list(s)){
  assert(!C.equip(s,hero,key))
  assert.equal(H.answer(s,code,1),null)
}
for(const team of [[1,2],[3,2]]){
  s.campaign.team=team
  for(let seed=1;seed<=70;seed++){
    const b=C.challenge(s,1,()=>3,seed)
    for(let i=0;b.phase!=='done';i++){
      assert(i<22)
      assert(C.act(b,C.hint(b)).length)
    }
    close(s)
    s=restore(s)
    if(team.every(id=>H.list(s,id).every(d=>d.open)))break
  }
}
assert.deepEqual(H.list(s).filter(d=>d.open).map(d=>d.code),all)
const pending=copy(s)
for (const {hero,code,key,card} of H.list(s)){
  const before=copy(s)
  assert(!C.equip(s,hero,key))
  for(const bad of [-1,.5,0,3,'1',null])assert.equal(H.answer(s,code,bad),null)
  assert.deepEqual(s,before)
  assert.deepEqual(H.answer(s,code,2),{first:true,fresh:true})
  assert.deepEqual(H.answer(s,code,2),{first:false,fresh:false})
  assert(C.equip(s,hero,key))
  const greeting=R.returning.greeting(s,hero)
  assert(greeting.length>4)
  assert.deepEqual(H.answer(s,code,1),{first:false,fresh:true})
  assert.equal(greeting,R.returning.greeting(s,hero))
  assert.equal(s.bonds[hero],(before.bonds[hero]||0)+1)
  assert.equal(s.pool.tickets,before.pool.tickets)
  assert.deepEqual(H.list(s,hero).find(d=>d.code===code).beat.answers,[2,1])
  assert(C.heroCards(hero,s.campaign)[3].id===card.id)
  assert.equal(card.kind,'结契')
  assert.equal(R.cardface.art(card),'sigil-'+card.id+'.webp')
  assert(existsSync(new URL('assets/'+R.cardface.art(card),import.meta.url)))
  assert(C.equip(s,hero,'base'))
  assert.equal(R.returning.greeting(s,hero),'')
  s=restore(s)
}
for(const change of [
  a=>a.homeward.push(a.homeward[0]),
  a=>a.homeward[0].code=14, a=>a.homeward[0].stage=31,
  a=>a.homeward[0].move='__proto__',a=>a.homeward[0].move='h71',
  a=>a.homeward[0].turn=5,a=>a.homeward[0].round=0,
  a=>a.homeward[0].enemy=[],a=>a.homeward[0].answers=[1,1],
  a=>a.homeward[0].answers=[0],a=>a.homeward[0].answers=['2'],
  a=>a.homeward.find(r=>r.code===11).move='s1a',
  a=>a.homeward.find(r=>r.code===22).move='h23',
  a=>a.homeward.find(r=>r.code===32).move='h31',
  a=>a.homeward.find(r=>r.code===11).turn=1,
  a=>a.homeward=null,a=>a.homeward[0]=1,
  a=>a.campaign.tactics={2:'any-other'},
])deny(s,change)
deny(pending,a=>a.campaign.tactics={1:'arc'})
deny(pending,a=>a.campaign.earned=['s1b'])
for(const team of [[1,2],[1,3],[2,3]])for(const ka of ['arc','bay'])for(const kb of ['arc','bay']){
  let t=copy(s)
  t.campaign.team=team
  assert(C.equip(t,team[0],ka))
  assert(C.equip(t,team[1],kb))
  const expected=team.map((h,i)=>'s'+h+[ka,kb][i][0])
  const contains=b=>{
    assert(b)
    const keys=[...b.player.pile,...b.player.hand,...b.player.used]
    assert.equal(new Set(keys).size,14)
    for(const id of expected)assert(keys.includes(id))
  }
  const watch=C.watchbook.begin(t,()=>3,1)
  contains(C.relay.pick(watch,0))
  C.watchbook.record(t,watch)
  const duel=C.league.begin(t,2,'spar',1)
  contains(duel.battle)
  assert(C.harbor.enter(t,1,1))
  const snapshot=copy(t.campaign.tactics)
  for (const item of [t.patrol.active,t.duels.active,t.harbor.active])assert.deepEqual(item.tactics,snapshot)
  for(const master of [false,true]){
    let b=C.challenge(t,5,()=>3,18,master)
    contains(b)
    const won=new Set()
    while(b.phase!=='done'){
      const a=C.hint(b)
      if(a.type==='play'){
        const play=b.player.hand[a.index]
        if(expected.includes(play)){
          won.add(play)
          counters.used++
        }
      }
      assert(C.act(b,a).length)
      t=restore(t)
      b=t.campaign.battle
    }
    const prev=copy(t.campaign.earned||[])
    const {receipt}=close(t)
    const gifted=receipt.win?[...won].filter(c=>!prev.includes(c)):[]
    assert.deepEqual((receipt.newTactics||[]).map(c=>c.id).sort(),gifted.sort())
    counters.branches++
    for(const h of team)assert(C.equip(t,h,'base'))
    t=restore(t)
    contains(C.league.resume(t).battle)
    assert(C.watchbook.resume(t,()=>3))
    for(const [id,key] of Object.entries(snapshot))assert(C.equip(t,+id,key))
  }
  deny(t,a=>{delete a.homeward})
}
assert(counters.used>=10)
console.log('归航邀约 · 六次战果、十二个回答、同局四模式及换牌往返通过',counters)

