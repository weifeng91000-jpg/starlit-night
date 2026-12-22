// node test-backplay.mjs — the real table and a disposable practice branch.
import assert from 'node:assert/strict'
globalThis.window = {}
for (const name of ['archive', 'campaign', 'summon']) await import('./'+name+'.js')
const { Campaign: C, Archive: A, Pool } = window
delete globalThis.window
const B = C.backplay, clone = structuredClone, level = () => 1
const stats = { games:0, points:0, trials:0, undo:0, boosts:0, swaps:0, passes:0, enemyPasses:0, changed:0 }
const versions = new Set()
const initialFreeze = Object.isFrozen(C.heroes[1].cards[0])

function account(cleared = 30) {
  const { state, warnings } = A.read(A.pack({
    v:2, campaign:{ ...C.initial(), cleared }, pool:{ ...Pool.initial(), owned:[1,2,3], tickets:8 },
  }))
  assert.deepEqual(warnings, [])
  return state
}
function start(stageId, seed, master = false, cleared = 30) {
  const st = account(cleared)
  assert(C.challenge(st, stageId, level, seed, master))
  return st
}
function restore(st) {
  const { state, warnings } = A.read(A.pack(st))
  assert.deepEqual(warnings, [])
  state.campaign = C.normalize(state.campaign, state.pool.owned, state)
  assert.deepEqual(state, st)
  return state
}
function stale(r) {
  assert.equal(r.view(), null)
  assert.equal(r.deck(), null)
  assert.equal(r.hint(), null)
  assert.equal(r.preview(0), null)
  assert.deepEqual(r.review(), [])
  assert.deepEqual(r.issue({ type:'pass' }), [])
  assert.equal(r.undo(), false)
  assert.equal(r.canUndo(), false)
}
const privateKeys = new Set(['seed','pile','used','swapped','enemySwapped','trace','sequence','closed','battle'])
function publicOnly(obj) {
  if (!obj || typeof obj !== 'object') return
  assert(Object.isFrozen(obj))
  if (obj.enemy) assert(!Object.hasOwn(obj.enemy,'hand'))
  for (const [key,value] of Object.entries(obj)) {
    assert(!privateKeys.has(key), key)
    publicOnly(value)
  }
}
function read(r, original, thorough = false) {
  const v = r.view()
  assert.deepEqual(v, C.view(original))
  const d=r.deck()
  assert.deepEqual(d,{used:original.player.used,...(original.tactics ? { tactics:original.tactics } : {})})
  assert(Object.isFrozen(d) && Object.isFrozen(d.used))
  assert(d.used.every(id=>typeof id==='string'))
  if (d.tactics) {
    publicOnly(d.tactics)
    for (const [id,variant] of Object.entries(d.tactics)) {
      assert(v.team.includes(+id))
      assert.equal(typeof variant,'string')
    }
  }
  assert.deepEqual(r.review(), C.review(original))
  assert.deepEqual(r.hint(), C.hint(original))
  if (thorough) {
    // The UI can reconstruct the public 14-card roster from this pair alone.
    const catalog={...v,...d}
    for (const id of v.team) assert.deepEqual(C.heroCards(id,catalog),C.heroCards(id,original))
    assert.deepEqual(C.deckCards(v.deck,catalog),C.deckCards(v.deck,original))
    for (const obj of [v,r.review(),r.hint()]) publicOnly(obj)
    for (const [index] of v.hand.entries()) for (const boost of [false,true]) {
      const preview = r.preview(index, boost)
      assert.deepEqual(preview, C.preview(original,index,boost))
      publicOnly(preview)
    }
    assert.equal(r.preview(-1),null)
    assert.equal(r.preview(v.hand.length),null)
    assert.equal(r.preview(0,1),null)
  }
}
const bad = [null,undefined,{},[],false,'play',{ type:'finish' },{type:'play'}, {type:'next'},
  ...[-1, 10, 0.25, NaN, '1'].map(index => ({ type:'play',index })),
  {type:'swap', index:0, boost:false}, {type:'pass',boost:false}, {type:'play',index:0,boost:1}]
function reject(r, extra = []) {
  const before = r.view(), frames = r.review(), undo = r.canUndo()
  for (const req of [...bad,...extra]) assert.deepEqual(r.issue(req),[])
  assert.deepEqual(r.view(), before)
  assert.deepEqual(r.review(), frames)
  assert.equal(r.canUndo(), undo)
}

// Compare every committed action (including all automatic AI reactions) with
// C.act on an exact twin. A refresh begins a new set of reachable positions.
function record(st, choose = () => null) {
  const p = st.campaign, b = p.battle
  const direct = clone(p), real = direct.battle, steps = [], choices = []
  versions.add(b.version)
  assert.equal(B.open(0),null)
  while (b.phase !== 'done') {
    assert(steps.length < 17)
    const before = clone(real), v = C.view(real)
    const cmd = choose(v,steps.length) ?? C.hint(real)
    const events = C.act(real,cmd)
    assert(events.length)
    assert.deepEqual(B.play(b,cmd),events)
    assert.deepEqual(b,real)
    assert.deepEqual(C.review(b),C.review(real))
    const step = { before, cmd, events, at:steps.length }
    steps.push(step)
    if (cmd.type !== 'next') choices.push(step)
    if (b.phase !== 'done') assert.deepEqual(B.list(),[])
    if (cmd.boost) stats.boosts++
    if (cmd.type === 'swap') stats.swaps++
    if (cmd.type === 'pass') stats.passes++
    if (events.some(e => e.type === 'pass' && e.side === 'enemy')) stats.enemyPasses++
  }
  const end = clone(b), published = B.list()
  assert(choices.length > 0 && choices.length <= 15)
  assert.equal(published.length,choices.length)
  assert.equal(new Set(published.map(row => row.id)).size,choices.length)
  for (const [i,row] of published.entries()) {
    const { before,cmd } = choices[i], v = C.view(before)
    assert(Number.isInteger(row.id))
    assert.deepEqual(row,{
      id:row.id, round:v.round, turn:v.turn, type:cmd.type, boost:!!cmd.boost,
      card:cmd.type==='pass'?null:v.hand[cmd.index], intent:v.intent,
    })
    publicOnly(row)
  }
  assert.deepEqual(C.finish(p), C.finish(direct))
  assert.deepEqual(p,direct)
  assert.equal(C.finish(p),null)
  assert.deepEqual(B.list(),published)
  stats.games++
  stats.points+=choices.length
  return { st, b, end, published, choices, steps, archive:A.pack(st), live:clone(b) }
}
function unchanged(game) {
  assert.equal(A.pack(game.st),game.archive)
  assert.deepEqual(game.b,game.live)
  assert.deepEqual(B.list(),game.published)
  assert.equal(C.finish(game.st.campaign), null)
  assert.equal(Object.isFrozen(C.heroes[1].cards[0]), initialFreeze)
}
function exercise(game, thorough = false) {
  const { choices,steps,published,end } = game
  let previous
  for (const [i,step] of choices.entries()) {
    const r = B.open(published[i].id)
    if (previous) stale(previous)
    previous = r
    assert.equal(r.canUndo(),false)
    assert.equal(r.undo(),false)
    read(r,step.before,thorough)
    const events = r.issue(step.cmd)
    assert.deepEqual(events,step.events)
    assert(r.canUndo())
    if (thorough) publicOnly(events)
    read(r,steps[step.at+1]?.before??end)
    assert(r.undo())
    assert.deepEqual(r.view(),C.view(step.before))
    stats.trials++
    stats.undo++
  }
  // A line can finish and back up all the way past next, pass and swap.
  const first=choices[0].at
  const r=B.open(published[0].id)
  stale(previous)
  for (const step of steps.slice(first)) assert.deepEqual(r.issue(step.cmd),step.events)
  read(r,end,true)
  assert.equal(r.view().phase,'done')
  assert.deepEqual(r.issue({type:'next'}),[])
  assert.equal(r.hint(),null)
  for (const step of steps.slice(first).reverse()) {
    assert(r.undo())
    assert.deepEqual(r.view(),C.view(step.before))
    stats.undo++
  }
  assert(!r.undo())
  unchanged(game)
  return r
}

// Disallow invalid requests without inventing a point. A swap keeps the
// announced card and the beat; passing with the index still selected is legal.
{
  const st=start(1,123,false,0), b=st.campaign.battle
  const before=clone(b)
  for (const cmd of [...bad,{type:'play',index:0,boost:true}]) assert.deepEqual(B.play(b,cmd),[])
  assert.deepEqual(b,before)
  const plan=[{type:'swap',index:2},{type:'pass',index:2},{type:'next',index:-1},{type:'pass'}]
  const g=record(st,(_,i)=>plan[i])
  assert.deepEqual(g.published.map(a=>[a.round,a.turn,a.type]),[[1,1,'swap'],[1,1,'pass'],[2,1,'pass']])
  assert.equal(g.published[0].intent.id,g.published[1].intent.id)
  const r=exercise(g,true)
  assert.equal(B.open('1'),null)
  assert.equal(B.open(-1),null)
  assert.equal(r.view().phase,'play')
  reject(r,[{type:'play',index:1,boost:true}])
  const [swap]=r.issue(plan[0])
  assert.equal(swap.to.id,r.view().hand[2].id)
  reject(r,[plan[0]])
  assert.throws(()=>{r.view().hand[0].name='changed'},TypeError)
  assert.throws(()=>{r.deck().used.push('test')},TypeError)
  assert.throws(()=>{swap.to.attack=999},TypeError)
  assert.throws(()=>{B.list()[0].intent.name='changed'},TypeError)
  B.list().splice(0)
  assert(r.undo())
  assert.deepEqual(r.view(),C.view(before))
  unchanged(g)
  B.clear()
  B.clear()
  stale(r)
  assert.deepEqual(B.list(),[])
  assert.equal(B.open(g.published[0].id),null)
}


// A replacement in-memory battle, even on a failed tap, invalidates all old
// handles. An archive can resume in the middle of a beat without re-creating
// already played decision points from the public trace.
for (const [stage,master,legacy,round] of [[2,false,true,false],[10,false,false,false],[15,true,false,false],[5,true,false,true]]) {
  const startState=start(stage,66,master), old=startState.campaign.battle
  assert(B.play(old,{type:round?'pass':'play',index:0}).length)
  if (!round) assert(B.play(old,{type:'swap',index:1}).length)
  if (legacy) {
    delete old.trace
    delete old.sequence
    delete old.startCleared
  }
  const resumed=restore(startState)
  const fresh=resumed.campaign.battle
  assert.notEqual(fresh,old)
  const g=record(resumed)
  assert.equal(g.published[0].turn,round?1:2)
  assert.equal(g.published[0].round,round?2:1)
  if (!round) assert(!C.view(g.choices[0].before).canSwap)
  if (legacy) assert.deepEqual(C.review(g.end),[])
  const r=exercise(g,true)
  const next=start(3,42).campaign.battle
  assert.deepEqual(B.play(next,{type:'next'}),[])
  stale(r)
  assert.deepEqual(B.list(),[])
  assert.equal(B.open(g.published[0].id),null)
}

// Deliberately vary only the hidden order of a real deal. The two initial
// practice views, hints, previews and visible points agree. Only a legal swap
// exposes one replacement; no draw order or hidden enemy hand is returned.
{
  const inspect=reverse=>{
    const st=start(10,11), b=st.campaign.battle
    if(reverse){
      b.player.pile.reverse()
      b.enemy.pile.reverse()
      b.enemy.hand.reverse()
      b.seed=12345
    }
    const g=record(st,(v)=>v.phase==='play'?{type:'pass'}:{type:'next'})
    const first=g.published[0]
    const r=B.open(first.id)
    const publicData=[r.view(),r.review(),r.hint(),r.preview(0),{...first,id:null},r.deck()]
    const swap=r.issue({type:'swap',index:0})
    publicOnly(swap)
    const received=r.view().hand[0].id
    assert.equal(received,swap[0].to.id)
    assert.deepEqual(r.deck(),{used:[]})
    assert(r.undo())
    assert.deepEqual(publicData[0],r.view())
    unchanged(g)
    return {publicData,received}
  }
  const x=inspect(false),y=inspect(true)
  assert.deepEqual(x.publicData,y.publicData)
  assert.notEqual(x.received,y.received)
}

// A real second beat must be planned again. The opponent's first move stays
// public and unchanged. Subsequent choices use the live Campaign engine.
for (const [stage,seed,master,oldCard,altCard] of [[10,11,false,'dawn1','h22'],[5,8,true,'dawn2','h12']]) {
  const g=record(start(stage,seed,master))
  const first=g.published[0]
  assert.equal(first.card.id,oldCard)
  assert.equal(g.end.winner,'enemy')
  for (let repeat=0;repeat<3;repeat++) {
    const r=B.open(first.id), ref=clone(g.choices[0].before)
    const index=r.view().hand.findIndex(card=>card.id===altCard)
    const alt={type:'play',index}
    assert.equal(r.view().intent.id,first.intent.id)
    assert.deepEqual(r.issue(alt),C.act(ref,alt))
    assert.equal(r.view().intent.id,C.view(ref).intent.id)
    assert.notEqual(r.view().intent.id,g.published[1].intent.id)
    assert.equal(r.review().length,1)
    assert.equal(r.review()[0].index,index)
    stats.changed++
    let count=0
    while(r.view().phase!=='done'){
      assert(count++<17)
      const cmd=r.hint()
      assert.deepEqual(cmd,C.hint(ref))
      const events=r.issue(cmd)
      assert(events.length)
      assert.deepEqual(events,C.act(ref,cmd))
      read(r,ref)
    }
    assert.equal(r.view().winner,'player')
    assert(r.undo())
    assert.notEqual(r.view().phase,'done')
    unchanged(g)
  }
  // One more restart on another beat still sees the original, not the branch.
  const point=g.published.at(-1).id
  const old=B.open(point)
  old.release()
  stale(old)
  const reopened=B.open(point)
  old.release()
  read(reopened,g.choices.at(-1).before)
  unchanged(g)
}

// Equipment is part of the deal. Verify the player's pre-branch hand,
// swaps, AI reactions and boost choices with altered fourteenth slots.
for(const option of ['reserve','duet','relic']) {
  const st=account(), p=st.campaign
  assert(C.equip(st,1,'echo') && C.equip(st,3,'vow'))
  assert(C.equipDeck(p,'oath',C.weave.make('oath',2,'wing',1,p.cleared)))
  p.team=[1,3]
  if(option==='reserve'){
    st.pool.owned.push(7)
    st.trained[7]=1
    assert(C.equipReserve(st,7))
  } else if(option==='duet'){
    assert(C.duets.remember(st,13,1))
    assert(C.duets.equip(st,13))
  } else {
    st.battles[1]=st.dawns[1]=true
    st.endings[11]={id:1,venue:8,page:11,last:11,support:2,flags:{item:'灯'},picked:{}}
    assert(C.equipRelic(st,8))
  }
  assert(C.challenge(st,25,()=>3,83,option==='duet'))
  const g=record(st)
  const branch=exercise(g,true)
  const shown=branch.view()
  assert.equal(shown[option],p[option])
  assert.deepEqual(shown.mix,p.mix)
  const deck=branch.deck()
  assert.deepEqual(deck,{used:[],tactics:{1:'echo',3:'vow'}})
  assert.throws(()=>{deck.tactics[1]='base'},TypeError)
  const played=shown.hand[0].id
  assert(branch.issue({type:'play',index:0}).length)
  assert.deepEqual(branch.deck(),{used:[played],tactics:deck.tactics})
  assert.deepEqual(deck.used,[])
  assert(branch.undo())
  assert.deepEqual(branch.deck(),deck)
  // A real equipment edit after settlement cannot rewrite the historical deal.
  assert(C.equipDeck(p,'dawn') && C.equip(st,1,'base') && C.equipRelic(st,0))
  assert.deepEqual(branch.view(),shown)
  assert.deepEqual(branch.deck(),deck)
  const old=g.published[0].id
  const next=start(5,92)
  assert(B.play(next.campaign.battle,{type:'pass'}).length)
  stale(branch)
  B.clear()
  const later=record(next)
  assert(later.published.every(point=>point.round>1))
  assert.equal(B.open(old),null)
}

// A pre-energy, late-game v1 board must stay uncharged on every branch.
{
  const st=account(), p=st.campaign
  const b=C.start(p,20,p.team,p.deck,st.pool.owned,92)
  assert.equal(b.version,1)
  const r=exercise(record(restore(st)),true)
  assert.equal(r.view().player.energy,undefined)
  assert.equal(r.preview(0,true),null)
  B.clear()
  stale(r)
}

// Exercise every campaign board and every legendary passive. A voluntary
// enemy pass stays an automatic event on the preceding action, never a point.
for (const master of [false,true]) {
  for(let stage=master?5:1;stage<=30;stage+=master?5:1) {
    const seed=stage===5?(master?20:6):stage*701
    const game=record(start(stage,seed,master,master?30:stage-1))
    const branch=exercise(game,stage===5||stage===30)
    if(stage===5)assert(game.steps.some(s=>s.events.some(e=>e.type==='pass'&&e.side==='enemy')))
    B.clear()
    stale(branch)
  }
}

// The trial API is not a second action path for watch or league tickets.
{
  const st=account()
  const relay=C.relay.open(st,level,52)
  const watch=C.relay.pick(relay,0)
  const rival=C.rival.open(st,1,'spar',51).battle
  assert.equal(watch.version,4)
  assert.equal(rival.version,5)
  for(const b of [watch,rival,{...watch,version:1},{...rival,version:2},null]) {
    const untouched=clone(b)
    assert.deepEqual(B.play(b,{type:'play',index:0}),[])
    assert.deepEqual(b,untouched)
    assert.deepEqual(B.list(),[])
  }
}
assert.deepEqual([...versions].sort(),[1,2,3])
assert(stats.boosts && stats.swaps && stats.passes && stats.enemyPasses)
assert(!Object.hasOwn(C.initial(),'backplay'))
console.log('同局再试',stats)

