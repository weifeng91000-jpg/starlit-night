// node test-duet-save.mjs · 内存账号，真实发牌、逐拍导入与战报回演。
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
const here = new URL('.', import.meta.url)
const game = existsSync(new URL('campaign.js', here)) ? here : new URL('../../outputs/scarlet-3d/', here)
globalThis.window = {}
for (const file of ['campaign','archive','summon','runtime']) await import(new URL(file + '.js', game))
const { Campaign: C, Archive: A, Pool, StarRuntime: { council, progression, chorus } } = window
delete globalThis.window
const { duets: D, watchbook: W, league: L, relay: P, rival: R } = C
const stats = { saves: 0, invalid: 0, clashes: 0, duets: 0, consultations: 0 }
const clone = structuredClone
const ranks = s => id => progression.rank(progression.xp(s, id))
const roster = side => side.hand.concat(side.pile, side.used).sort()
const duet = id => 'pair' + id
const mix = ['wing1', 'tide0', 'tide2']
function profile(cleared = 30, team = [1,2]) {
  return A.read(JSON.stringify({
    v: 2, campaign: { ...C.initial(), team, cleared },
    pool: { ...Pool.initial(), owned: [1,2,3,4,5,6,7,8] },
    trained: { 4: true }, xp: { 1: 215, 2: 310 }, bonds: { 1: 9 },
  })).state
}
function restore(s) {
  const before = clone(s)
  const { state, warnings } = A.read(A.pack(s))
  assert.deepEqual(warnings, [])
  assert.deepEqual(s, before)
  assert.deepEqual(state, before)
  if (s.campaign) assert.deepEqual(C.normalize(state.campaign, state.pool.owned, state), before.campaign)
  stats.saves++
  return state
}
function invalid(s, edit) {
  const bad = clone(s)
  edit(bad, bad.campaign, bad.campaign?.battle)
  assert.throws(() => A.pack(bad))
  assert.throws(() => A.read(JSON.stringify(bad)))
  stats.invalid++
  return bad
}
for (const id of D.ids) {
  const st=profile(5,[1,4])
  assert.equal(C.equipReserve(st,4),false)
  const original=clone(st)
  assert.equal(D.arrange(st,id),false)
  const results=D.crew(id).map(n=>chorus.listen(C,id,n))
  assert.equal(chorus.listen(C,id,8),null)
  assert.notEqual(results[0].enemy.hp,results[1].enemy.hp)
  for (const {frame,player,enemy} of results) {
    assert.deepEqual(C.rehearse(frame,0).player,player)
    assert.equal(26-player.damage,enemy.hp)
    assert.match(player.tags[0],/^合奏 · /)
  }
  assert.deepEqual(st,original)
  assert.equal(D.remember(st,id,D.crew(id)[0]).first,true)
  assert.equal(D.arrange(st,id),true)
  assert.equal(C.deckCards(st.campaign.deck,st.campaign)[3].pair,id)
  assert.equal(D.team(restore(st).campaign.team),id)
  const team=st.campaign.team.reverse()
  assert.equal(D.arrange(st,id),true)
  assert.equal(st.campaign.team,team)
  const inProgress=C.challenge(st,1,ranks(st),725)
  assert.ok(inProgress)
  assert.equal(D.arrange(st,id),false)
  restore(st)
}
function rejects(s, fn, expected = false) {
  const before = clone(s)
  assert.equal(fn(), expected)
  assert.deepEqual(s, before)
}
function record(s,id,lead) {
  const first = D.heard(s,id).length === 0
  const before = clone(s)
  assert.deepEqual(D.remember(s,id,lead), {first,fresh:true})
  ;(before.chords ??= []).push(10 * id + lead)
  if (first) for (const h of D.crew(id)) before.bonds[h] = (before.bonds[h] || 0) + 3
  assert.deepEqual(s,before)
  const loaded = restore(s)
  assert.deepEqual(D.remember(loaded,id,lead),{first:false,fresh:false})
  assert.deepEqual(loaded,before)
}
function ready(id, reverse = false) {
  const team = D.crew(id)
  if (reverse) team.reverse()
  const s = profile(30,team)
  s.dawns[1] = s.battles[1] = true
  s.endings[11] = {id:1,last:11,page:11,venue:8,support:2,flags:{item:'灯'},picked:{}}
  record(s,id,team[0])
  assert.ok(D.equip(s,id))
  assert.ok(C.equipDeck(s.campaign,'wing',mix))
  assert.ok(C.equip(s,team[0],'echo'))
  assert.ok(C.equip(s,team[1],'vow'))
  return restore(s)
}
function loadout(s,id) {
  const p = s.campaign
  assert.equal(p.duet, id)
  assert.equal(p.reserve, undefined)
  assert.equal(p.relic, undefined)
  const ids = C.deckCards(p.deck,p).map(c=>c.id)
  assert.deepEqual(ids,[...(p.mix || [0,1,2].map(i=>p.deck+i)),duet(id)])
  return p.team.flatMap(n=>C.heroCards(n,p).map(c=>c.id)).concat(ids).sort()
}

// 不要求先开远征。好感或只收录其中一人不能替代双方的回忆，未持有绯雪时也不行。
{
  const s = profile(0)
  delete s.campaign
  s.pool = Pool.initial()
  s.bonds = {1:35,2:45,3:20}
  s.letters['1-field-0'] = true
  rejects(s,()=>D.remember(s,12,1),null)
  s.letters['2-night-1'] = s.letters['3-field-0'] = true
  assert.equal(D.open(s,13),false)
  assert.equal(D.open(s,12),true)
  record(s,12,2)
  assert.equal(D.equip(s,12),false)
  const t = restore(s)
  t.campaign = C.initial()
  assert.ok(D.equip(t,12))
  const before = clone(C.challenge(t,1,ranks(t),112))
  assert.ok(before)
  record(t,12,1)
  assert.deepEqual(t.campaign.battle,before)
  assert.equal(C.tactics(t,1).options[2].unlocked,true)
  invalid(t,u=>delete u.letters['2-night-1'])
  invalid(t,u=>delete u.chords)
  const n = profile(0)
  n.afterhours = { 2:{album:{0:{
    v:1,look:'field',note:'',move:0,flag:'',chapter:3,line:0,a:0,b:0,
    play:{step:0,wrong:0,help:true},touch:null,done:false,
  }}} }
  n.dawns[3]=n.battles[3]=true
  record(n,23,3)
}
{
  const s = profile(4)
  assert.deepEqual(D.ids,[12,13,23])
  assert.equal(D.open(s,12),false)
  s.campaign.cleared = 5
  for (const id of D.ids) {
    const [a,b] = D.crew(id)
    assert.equal(D.team([a,b]),id)
    assert.equal(D.team([b,a]),id)
    assert.equal(D.card(id).pair,id)
    assert.equal(D.open(s,id),true)
    rejects(s,()=>D.equip(s,id))
    rejects(s,()=>D.remember(s,id,4),null)
    record(s,id,b)
    record(s,id,a)
    assert.deepEqual(D.heard(s,id).sort(),[a,b])
  }
  assert.equal(s.chords.length,6)
  assert.deepEqual(s.bonds,{1:15,2:6,3:6})
  assert.equal(s.campaign.duet,undefined)
  assert.equal(C.tactics(s,1).options.find(o=>o.id==='vow').unlocked,true)
  for (const bad of [0,21,14,11,'12',null]) {
    assert.equal(D.open(s,bad),false)
    rejects(s,()=>D.remember(s,bad,1),null)
  }
  for(const chords of [null,0,{},[121,121],[123],['121'],[121.5],[231],[0],[[121]]])
    invalid(s,t=>{t.chords=chords})
  invalid(s,t=>{t.pool.owned=[1,2]})
  invalid(s,(_,p)=>p.cleared--)
  for (const id of [13,23,'12',0,null])invalid(s,(_,p)=>{p.duet=id})
}
// 第四位互斥。不能从未获得的合奏、失效的援护或信物切换，前三位混组保持原样。
{
  const s = ready(12)
  const p = s.campaign
  rejects(s,()=>D.equip(s,13))
  rejects(s,()=>C.equipReserve(s,5))
  rejects(s,()=>C.equipRelic(s,18))
  rejects(s,()=>C.equipDeck(p,'wing',['wing1','tide0','pair12']))
  assert.ok(C.equipReserve(s,4))
  assert.equal(p.duet,undefined)
  assert.equal(C.deckCards(p.deck,p)[3].id,C.reserveCard(4).id)
  assert.ok(D.equip(s,12)); loadout(s,12)
  assert.ok(C.equipRelic(s,8))
  assert.equal(p.duet,undefined)
  assert.equal(C.deckCards(p.deck,p)[3].id,'r8')
  assert.ok(D.equip(s,12)); loadout(s,12)
  assert.ok(D.equip(s,0))
  assert.equal('duet' in p,false)
  assert.deepEqual(C.deckCards(p.deck,p).map(c=>c.id),[...mix,'wing3'])
  restore(s)
}

// 只接受当前档已结契且未上阵的伙伴。更换第四位来源时不保留后台合奏，改回原队也须自行佩戴。
for (const seat of [0,1]) {
  const s = ready(12,true), p=s.campaign
  s.pool.owned.pop()
  for (const [i,id] of [[seat,1],[seat,2],[seat,8],[seat,'4'],[2,4],[-1,4],['0',4]])
    rejects(s,()=>C.recruit(s,i,id))
  record(s,seat===0?13:23,3)
  assert.ok(C.recruit(s,seat,3))
  assert.equal(p.duet,undefined)
  assert.deepEqual(p.mix,mix)
  assert.ok(C.equipReserve(s,4))
  assert.ok(C.recruit(s,seat,5))
  assert.equal(p.reserve,4)
  assert.ok(C.recruit(s,seat,4))
  assert.equal(p.reserve,undefined)
  assert.ok(C.equipRelic(s,8))
  assert.ok(C.recruit(s,seat,2-seat))
  assert.equal(p.relic,8)
  assert.equal(p.duet,undefined)
  assert.deepEqual(p.team,[2,1])
  assert.ok(D.equip(s,12))
  loadout(restore(s),12)
}

// 用真实发牌寻找特定起手，不改敌方意图、随机状态或抽牌顺序。
function deal(s,stage,master,previous) {
  const id = s.campaign.duet
  for (let seed=1;seed<=96;seed++) {
    const t=clone(s), b=C.challenge(t,stage,ranks(t),seed,master)
    assert.ok(b)
    const hand=C.view(b).hand
    if (hand.some(c=>c.pair===id) && hand.some(c=>!c.pair && c.element===previous)) return t
  }
  assert.fail('未能找到合奏起手 '+id+' '+previous)
}
function exposed(board) {
  for(const side of [board.player,board.enemy])
    for(const field of ['hand','pile','seed','trace'])assert.equal(field in side,false)
  for(const field of ['seed','pile','trace','chords'])assert.equal(field in board,false)
}
function play(b,a,history) {
  const before=clone(b), preview=a.type==='play'?C.preview(b,a.index,a.boost):null
  assert.deepEqual(b,before)
  const [event]=C.act(b,a)
  assert.ok(event)
  if (preview) {
    assert.equal(event.type,'clash')
    assert.deepEqual(event.preview,preview)
    history.push(preview)
    stats.clashes++
  }
  return event
}
function replay(b,history) {
  const before=clone(b), frames=C.review(b)
  assert.equal(frames.length,history.length)
  for(const [i,f] of frames.entries()){
    exposed(f)
    assert.equal(f.intent.id,b.enemy.used[i])
    assert.equal(f.hand[f.index].id,b.player.used[i])
    assert.deepEqual(C.rehearse(f,f.index,f.boost),history[i])
  }
  assert.deepEqual(b,before)
  return frames
}
const reports=new Map()
for(const [id,prev,stage,master] of [
  [12,'月',1,false],[12,'水',7,false],[13,'风',8,false],
  [13,'月',9,false],[23,'风',11,false],[23,'水',14,false],
  [12,'月',20,true],[23,'水',30,true],
]) {
  let s=deal(ready(id,!!(stage%2)),stage,master,prev)
  const b=s.campaign.battle, me=loadout(s,id)
  const view=C.view(b)
  exposed(view)
  assert.equal(view.duet,id)
  assert.equal(b.version,master?3:stage>=4?2:1)
  assert.deepEqual(roster(b.player),me)
  assert.deepEqual(roster(b.enemy),view.stage.cards.map(c=>c.id).sort())
  assert.equal(new Set(me).size,14)
  assert.ok(!roster(b.enemy).some(i=>i.startsWith('pair')))
  rejects(s,()=>D.equip(s,0))
  rejects(s,()=>C.recruit(s,0,4))
  rejects(s,()=>C.equipRelic(s,8))
  rejects(s,()=>C.equipReserve(s,4))
  const history=[]
  const idx=view.hand.findIndex(c=>!c.pair&&c.element===prev)
  const firstPair=view.hand.findIndex(c=>c.pair===id)
  const neutral=C.preview(b,firstPair)
  assert.equal(neutral.player.tags.some(t=>t.includes('合奏')),false)
  play(b,{type:'play',index:idx},history)
  s=restore(s)
  const live=s.campaign.battle,index=live.player.hand.indexOf(duet(id))
  const effect=D.effect(id,prev)
  assert.ok(effect)
  const {player,preview:{player:outcome}}=play(live,{type:'play',index},history)
  assert.equal(player.id,duet(id))
  assert.ok(outcome.tags.some(x=>x.includes(effect)))
  if (!master) {
    // 取出合奏牌的两条效果，独立验算基础值、换色和克制，避免只核对同一结算器的输出。
    const before=replay(live,history)[1], self=before.player
    const chain=player.element!==prev
    const power=player.attack+self.charge+(C.strong[player.element].includes(before.intent.element)?3:0)
      +(chain&&['风','月'].includes(player.element)?2:0)
    const key=id+prev
    const extra=(total,base,applies)=>assert.ok(applies?total>base:total===base,key+' '+total+' / '+base)
    extra(outcome.attack,power,['12月','13风','23风'].includes(key))
    extra(outcome.shield+outcome.blocked,self.shield+player.shield,['12水','13月'].includes(key))
    extra(outcome.reflect,0,key==='12水')
    extra(outcome.charge,Number(key==='23水'),['13月','23风'].includes(key))
    assert.equal(outcome.pierce,key==='12月'||key==='13风')
    extra(outcome.heal,Math.min(self.maxHp-self.hp,key==='12月'?3:0),key==='23水'&&self.hp<self.maxHp)
  }
  stats.duets++
  s=restore(s)
  let countdown=40
  while(s.campaign.battle.phase!=='done'){
    assert.ok(--countdown>0)
    const current=s.campaign.battle
    play(current,C.hint(current),history)
    s=restore(s)
  }
  const done=s.campaign.battle, frames=replay(done,history)
  assert.deepEqual(C.rehearse(frames[0],firstPair),neutral)
  assert.equal(frames[1].hand[frames[1].index].pair,id)
  reports.set(stage,frames)
  const before=clone(s)
  const result=C.finish(s.campaign)
  assert.equal(C.finish(s.campaign),null)
  assert.ok(result && !result.newTactics?.some(c=>c.pair))
  if(result.win)progression.expedition(s,done.team,result,C.stages[stage-1].boss)
  assert.deepEqual(s.chords,before.chords)
  assert.equal(s.campaign.duet,id)
  assert.ok(!(s.campaign.earned||[]).some(v=>v.startsWith('pair')))
  restore(s)
}

// 存档不能把曲目挪给其他队伍，换掉原组第四张却保留标记，或偷塞到敌人的手牌里。
{
  const s=deal(ready(12),7,false,'月')
  const b=s.campaign.battle
  const slot=b.player.hand.indexOf(duet(12))
  assert.ok(slot>=0)
  for(const edit of [
    (_,p)=>delete p.duet,
    (_,p,b)=>delete b.duet,
    (_,p,b)=>{p.duet=b.duet=13},
    (_,p,b)=>{b.reserve=4},
    (_,p,b)=>{b.relic=8},
    (_,p)=>{p.reserve=4},
    (_,p)=>{p.relic=8},
    (_,p)=>{p.team=[1,3]},
    (_,p,b)=>{b.team=[1,3]},
    (_,p,b)=>{b.player.hand[slot]='wing3'},
    (_,p,b)=>{b.player.hand[slot]=duet(13)},
    (_,p,b)=>{b.enemy.pile[0]=duet(12)},
    (_,p,b)=>{b.player.pile[0]=duet(12)},
    (s)=>{s.chords=[132]},
  ]) {
    const bad=invalid(s,edit)
    assert.equal(C.normalize(bad.campaign,bad.pool.owned,bad).battle,null)
  }
  invalid(s,(_,p)=>{p.earned=[duet(12)]})
  C.act(b,{type:'play',index:slot})
  restore(s)
  const invalidTrace=invalid(s,(_,p,b)=>{b.trace[0].hand[slot]='wing3'})
  assert.deepEqual(C.review(invalidTrace.campaign.battle),[])
  const old=profile()
  C.challenge(old,7,ranks(old),123)
  const stable=clone(old.campaign)
  record(old,12,1)
  assert.deepEqual(old.campaign,stable)
  rejects(old,()=>D.equip(old,12))
  C.quit(old.campaign)
  assert.ok(D.equip(old,12))
  restore(old)
}

// 牌会两档对手都只读前三张混组。无合奏的旧巡夜票与无逐拍历史的开局照原规则续玩。
for(const id of D.ids) {
  const s=ready(id)
  for(const tier of ['spar','crown']) for(let captain=1;captain<=L.total;captain++) {
    const run=R.open(s,captain,tier,471+captain)
    assert.ok(run&&!run.ticket.duet&&!run.battle.duet)
    assert.ok(roster(run.battle.player).includes('wing3'))
    for(const side of [run.battle.player,run.battle.enemy])
      assert.ok(!roster(side).some(x=>x.startsWith('pair')))
    assert.equal(R.restore(s,{...run.ticket,duet:id}),null)
  }
  D.equip(s,0)
  delete s.chords
  const old={...P.open(s,ranks(s),130).ticket,version:1}
  assert.equal(P.pick(P.restore(s,ranks(s),old),0).duet,undefined)
  const b=C.challenge(s,1,ranks(s),213)
  C.act(b,{type:'play',index:0})
  delete b.trace
  const t=restore(s), live=t.campaign.battle
  record(t,id,D.crew(id)[0])
  assert.equal(live.duet,undefined)
  let guard=36
  while(live.phase!=='done'){
    assert.ok(--guard)
    C.act(live,C.hint(live))
  }
  assert.deepEqual(C.review(live),[])
  assert.ok(C.finish(t.campaign))
  assert.ok(D.equip(t,id))
  restore(t)
}

// 巡夜锁定旧队，牌会剥离所有第四格替换。另开远征时，两份票据的回放不借用当前阵容。
{
  let s=ready(12)
  record(s,13,1)
  const seed=Array.from({length:32},(_,i)=>i+1).find(n=>{
    const trial=P.open(s,ranks(s),n)
    return P.pick(trial,0).player.hand.includes(duet(12))
  })
  assert.ok(seed)
  const first=W.begin(s,ranks(s),seed)
  assert.ok(first)
  assert.equal(first.ticket.duet,12)
  assert.equal(first.ticket.version,2)
  assert.ok(P.pick(first,0))
  assert.equal(W.record(s,first),null)
  const duel=L.begin(s,3,'spar',332)
  assert.ok(duel)
  assert.equal('duet' in duel.ticket,false)
  assert.equal('duet' in duel.battle,false)
  assert.deepEqual(duel.battle.mix,mix)
  assert.ok(roster(duel.battle.player).includes('wing3'))
  assert.ok(!roster(duel.battle.player).includes(duet(12)))
  for (const mod of [{version:1},{duet:13},{reserve:4},{relic:8}])
    invalid(s,t=>Object.assign(t.patrol.active,mod))
  invalid(s,t=>{t.duels.active.duet=12})
  assert.equal(R.restore(s,{...duel.ticket,duet:12}),null)
  assert.ok(C.recruit(s,1,3))
  assert.ok(D.equip(s,13))
  assert.ok(C.challenge(s,20,ranks(s),214,true))
  const frozen=clone(s.campaign), receipts=clone(s.chords)
  s=restore(s)
  const hits=[]
  let limit=45
  while (s.patrol.active) {
    assert.ok(--limit>0)
    const run=W.resume(s,ranks(s))
    assert.equal(run.ticket.duet,12)
    if(run.phase==='route')assert.ok(P.pick(run,0))
    else if(run.phase==='result')assert.ok(P.next(run))
    else {
      const board=P.view(run).battle
      exposed(board)
      assert.equal(board.duet,12)
      assert.deepEqual(board.team,[1,2])
      assert.ok(roster(run.battle.player).includes(duet(12)))
      const index=board.hand.findIndex(c=>c.pair===12)
      const [hit]=P.act(run,{type:'play',index:index<0?0:index})
      assert.equal(hit.type,'clash')
      hits.push(hit.preview)
    }
    W.record(s,run)
    assert.equal(W.record(s,run),null)
    s=restore(s)
  }
  const movie=P.replay(s,ranks(s),s.patrol.last)
  assert.equal(movie.phase,'done')
  assert.ok(movie.frames.flat().some(f=>f.hand[f.index].pair===12))
  assert.deepEqual(movie.frames.flat().map(f=>C.rehearse(f,f.index,f.boost)),hits)
  invalid(s,t=>{t.patrol.last.duet=13})
  assert.equal(s.patrol.nights,1)
  limit=32
  while(s.duels.active) {
    assert.ok(--limit>0)
    const run=L.resume(s)
    assert.equal(run.battle.duet,undefined)
    assert.ok(R.act(run,C.hint(run.battle)).length)
    L.record(s,run)
    assert.equal(L.record(s,run),null)
    s=restore(s)
  }
  const last=R.restore(s,s.duels.last)
  assert.equal(last.battle.phase,'done')
  assert.equal(s.duels.played,1)
  assert.ok(C.review(last.battle).every(frame=>frame.hand.every(c=>!c.pair)))
  invalid(s,t=>{t.duels.last.duet=12})
  assert.deepEqual(s.chords,receipts)
  assert.deepEqual(s.campaign,frozen)
}

// 同一份公开战报锁两人应保留合奏，解锁改队时退回主套，使用与撤销后的真实开局均须匹配预览。
{
  let kept=0, replaced=0, stale=0
  for(const [stage,id] of [[C.stages[0],12],[C.stages[7],13],[C.masterStage(20),12],[C.masterStage(30),23]]) {
    const s=ready(id,!!(stage.id%2)), p=s.campaign, records=reports.get(stage.id)
    const source=clone(s), publicCopy=clone(records)
    const session=council.consider(C,p,s.pool.owned,stage,ranks(s),records)
    assert.ok(session)
    const kits=session.select(3).kits
    for(const [mask,pin] of [[3,-1],[3,kits.findIndex(k=>k.mix)],[0,-1],[1,-1],[2,-1]]){
      const {before,after,exchange,unchanged}=session.select(mask,pin)
      assert.deepEqual(s,source)
      assert.deepEqual(records,publicCopy)
      assert.equal(before.set.duet,id)
      const retain=D.team(after.set.team)===id
      if(mask===3)assert.ok(retain)
      assert.equal(after.set.duet,retain?id:undefined)
      assert.deepEqual(after.cards.filter(c=>c.pair).map(c=>c.pair),retain?[id]:[])
      if(exchange)assert.ok(after.cards.some(c=>c.id===exchange.next.c.id))
      if(!unchanged)assert.ok(session.apply(before.set,after.set))
      const loaded=restore(s)
      const b=C.challenge(loaded,stage.id,ranks(loaded),334,!!stage.master)
      assert.ok(b)
      assert.deepEqual(roster(b.player),after.cards.map(c=>c.id).sort())
      stats.consultations++
      if(!unchanged) {
        if(retain)kept++
        else replaced++
        assert.ok(session.apply(after.set,before.set))
        assert.deepEqual(s,source)
      }
      if(!retain && !stale){
        assert.ok(session.apply(before.set,after.set))
        // 旧推演生成后若另装信物或援护，不能再把合奏牌撤销回同一格。
        assert.ok(C.equipRelic(s,8))
        rejects(s,()=>session.apply(after.set,before.set))
        restore(s)
        const helper=s.pool.owned.find(n=>n>=4&&!p.team.includes(n))
        s.trained[helper]=true
        assert.ok(C.equipReserve(s,helper))
        rejects(s,()=>session.apply(after.set,before.set))
        restore(s)
        if(!source.trained[helper])delete s.trained[helper]
        assert.ok(C.equipReserve(s,0))
        assert.ok(session.apply(after.set,before.set))
        assert.deepEqual(s,source)
        stale++
      }
    }
  }
  assert.ok(kept && replaced && stale)
}
console.log('合奏解锁与首次奖励、组队换位、合奏六式、远征和巡夜存读、牌会隔离、公开战报与配队推演通过',stats)
