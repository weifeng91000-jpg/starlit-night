// node test-formation.mjs · 只用内存账号、正式装备接口与存档编解码。
import assert from 'node:assert/strict'
globalThis.window = {}
for (const f of ['campaign', 'archive', 'summon']) await import('./' + f + '.js')
const { Campaign: C, Archive: A, Pool } = window
delete globalThis.window
const F = C.formation
const clone = structuredClone
const all = [1,2,3,4,5,6,7,8]
const stats = { saves: 0, rejected: 0, transitions: 0, beats: 0 }
const blank = () => [1,2,3,4].map(slot => ({ slot, config: null, active: false }))
const account = (cleared = 0, owned = [1,2]) => A.read(JSON.stringify({
  v: 2, pool: { ...Pool.initial(), owned }, campaign: { ...C.initial(), cleared }
})).state
function restore(st) {
  const before = clone(st)
  const { state, warnings } = A.read(A.pack(st))
  assert.deepEqual(warnings, [])
  assert.deepEqual(st, before)
  assert.deepEqual(state, before)
  assert(F.valid(state))
  if (state.campaign) assert.deepEqual(C.normalize(state.campaign, state.pool.owned, state), before.campaign)
  stats.saves++
  return state
}
function refused(st, op) {
  const before = clone(st)
  assert.equal(op(), false)
  assert.deepEqual(st, before)
}
function cards(st) {
  const p = st.campaign
  return p.team.flatMap(id => C.heroCards(id, p)).concat(C.deckCards(p.deck, p))
}
function locked(st) {
  const rows = F.list(st)
  assert.equal(rows.length, 4)
  assert.equal(F.preview(st, 2).cards.length, 14)
  refused(st, () => F.store(st, 1, true))
  refused(st, () => F.clear(st, 1))
  refused(st, () => F.load(st, 1))
}
function load(st, slot) {
  const p = st.campaign, before = clone(st)
  const wanted = F.preview(st, slot)
  assert.equal(wanted.active, false)
  assert(F.load(st, slot))
  assert.equal(st.campaign, p, 'UI 持有的 campaign 引用必须保持有效')
  assert.deepEqual(cards(st), wanted.cards)
  assert.equal(new Set(wanted.cards.map(x => x.id)).size, 14)
  const next = before.campaign
  const prefs = { ...next.tactics }
  for (const id of wanted.config.team) delete prefs[id]
  Object.assign(prefs, wanted.config.tactics)
  for (const item of ['mix','tactics','relic','reserve','duet']) delete next[item]
  Object.assign(next, wanted.config)
  if (Object.keys(prefs).length) next.tactics = prefs
  assert.deepEqual(st, before, '仅替换阵容字段和所选两人的专属技')
  assert(F.list(st)[slot - 1].active)
  refused(st, () => F.load(st, slot))
}

// 可无远征进度的旧档。仅两位起始角色也可以按存入的先后次序换位。
{
  const old = restore(A.read(JSON.stringify({ v:2, pool: Pool.initial() })).state)
  assert.deepEqual(F.list(old), blank())
  refused(old, () => F.store(old, 1))
  const st = restore(account())
  assert.deepEqual(F.list(st), blank())
  for (const slot of [0, 5, 1.5, '1', null, true, undefined, NaN]) {
    for (const f of [F.store, F.load, F.clear]) refused(st, () => f(st, slot))
    assert.equal(F.preview(st, slot), null)
  }
  assert(F.store(st, 3))
  assert.deepEqual(st.formations, [{ slot:3, team:[1,2], deck:'dawn' }])
  refused(st, () => F.store(st, 3, true))
  refused(st, () => F.load(st, 1))
  refused(st, () => F.clear(st, 1))
  st.campaign.team.reverse()
  refused(st, () => F.store(st, 3))
  refused(st, () => F.store(st, 3, 1))
  assert(F.store(st, 1))
  assert(F.store(st, 3, true))
  assert(F.list(st)[0].active && F.list(st)[2].active)
  st.campaign.team.reverse()
  load(st, 3)
  assert.deepEqual(st.campaign.team, [2,1])
  assert(F.clear(st, 1))
  assert.deepEqual(restore(st).formations.map(s => s.slot), [3])
  assert(F.clear(st, 3))
  assert(!Object.hasOwn(restore(st), 'formations'))
}

// 章节门槛未到，也可以通过已收私笺和好感获得原有两条专属技。
{
  const st = account()
  st.letters['1-field-0'] = true
  st.bonds[2] = 12
  assert(C.equip(st, 1, 'echo') && C.equip(st, 2, 'vow'))
  assert(F.store(st, 1))
  assert(C.equip(st, 1, 'base') && C.equip(st, 2, 'base'))
  assert(F.store(st, 4))
  const again = restore(st)
  load(again, 1)
  assert.deepEqual(again.campaign.tactics, {1:'echo',2:'vow'})
  load(again, 4)
  assert(!Object.hasOwn(again.campaign, 'tactics'))
  restore(again)
}

// 以真实战斗胜局和真实首次回答获得六张归航牌。
function veteran() {
  let st = account(30, all)
  const p = st.campaign
  p.trophies = [5, 20]
  assert(C.wearTrim(p, 20))
  st.logbook = [1]
  st.trained[5] = true
  st.xp[4] = 70
  assert.equal(Pool.draw(st.pool, 1, () => 0)[0].id, 4)
  assert(C.canReserve(st, 4))
  st.battles[1] = st.dawns[1] = true
  st.endings[11] = { id:1, last:11, page:11, venue:8, support:2, flags:{item:'灯'}, picked:{} }
  assert(C.duets.remember(st, 23, 2).first)
  for (const [seat, hero] of [[1,2],[1,3],[0,2]]) {
    if (p.team[seat] !== hero) assert(C.recruit(st, seat, hero))
    for (let n = 1; n <= 16 && st.homeward?.length !== 6; n++) {
      const b = C.challenge(st, 5, () => 3, n * 24501)
      while (b.phase !== 'done') assert(C.act(b, C.hint(b)).length)
      const frames = C.review(b), receipt = C.finish(p)
      for (const code of C.homeward.collect(st, receipt, frames)) assert(C.homeward.answer(st, code, 1).first)
    }
  }
  assert.equal(st.homeward.length, 6)
  assert(C.recruit(st, 0, 1))
  assert(C.recruit(st, 1, 2))
  return restore(st)
}
const full = veteran()
const mix = ['wing1','tide0','tide2']
// 原技、私笺、誓约、追潮和归灯的任意组合均可记下并重建。
{
  const keys = ['base','echo','vow','arc','bay']
  const id = (hero, key) => key === 'base' ? 'h' + hero + '4' : 's' + hero + key[0]
  for (const team of [[1,2],[1,3],[2,3]]) {
    const st = clone(full)
    st.campaign.team = team.slice()
    for (const x of keys) for (const y of keys) {
      assert(C.equip(st, team[0], x) && C.equip(st, team[1], y))
      assert(F.store(st, 3, true))
      assert(C.equipDeck(st.campaign, 'cinder'))
      for (const n of team) assert(C.equip(st, n, 'base'))
      load(st, 3)
      const deck = cards(restore(st))
      assert.deepEqual([deck[3].id, deck[8].id], [id(team[0], x), id(team[1], y)])
    }
  }
}
function book() {
  const st = clone(full), p = st.campaign
  assert(C.equip(st, 1, 'arc') && C.equip(st, 2, 'vow') && C.equip(st, 3, 'echo'))
  assert(C.equipDeck(p, 'wing', mix))
  assert(C.equipRelic(st, 8))
  assert(F.store(st, 4))
  assert.deepEqual(st.formations[0], {
    slot:4, team:[1,2], deck:'wing', mix, tactics:{1:'arc',2:'vow'}, relic:8
  })
  assert(C.equip(st, 3, 'vow'))
  assert(F.list(st)[3].active, '未上阵角色偏好不参与比较')
  refused(st, () => F.store(st, 4, true))
  assert(C.recruit(st, 1, 3) && C.equip(st, 1, 'base') && C.equip(st, 3, 'bay'))
  assert(C.equipDeck(p, 'tide') && C.equipReserve(st, 4))
  assert(F.store(st, 1))
  assert(C.recruit(st, 0, 2) && C.equip(st, 2, 'echo') && C.equip(st, 3, 'arc'))
  assert(C.equipDeck(p, 'nova', C.weave.make('nova', 2, 'glass', 1, 30)))
  assert(C.duets.equip(st, 23))
  assert(F.store(st, 2))
  assert(C.recruit(st, 0, 7) && C.recruit(st, 1, 4))
  assert(C.equipDeck(p, 'dawn') && C.equipReserve(st, 5))
  assert(F.store(st, 3))
  assert.deepEqual(F.list(st).map(x => x.config.team), [[1,3],[2,3],[7,4],[1,2]])
  assert.deepEqual(F.list(st)[2].config, { team:[7,4], deck:'dawn', reserve:5 })
  assert.equal(F.preview(st, 1).cards.at(-1).id, 'h44')
  assert.equal(F.preview(st, 2).cards.at(-1).id, 'pair23')
  assert.equal(F.preview(st, 4).cards.at(-1).venue, 8)
  return restore(st)
}
const ready = book()
{
  const st = clone(ready)
  const view = F.preview(st, 4), row = F.list(st)[3]
  const previous = clone(view)
  for (const value of [view, row]) {
    value.config.team.reverse()
    value.config.mix[0] = 'nova0'
    value.config.tactics[1] = 'base'
    value.config.relic = 13
  }
  view.cards[3].name = '改写显示副本'
  view.cards.pop()
  assert.deepEqual(F.preview(st, 4), previous)
  assert.deepEqual(st, ready)
  assert(C.equip(st, 1, 'bay') && C.equip(st, 2, 'arc') && C.equip(st, 3, 'vow'))
  load(st, 1)
  assert.deepEqual(st.campaign.tactics, {2:'arc',3:'bay'})
  load(st, 4)
  assert.deepEqual(st.campaign.tactics, {1:'arc',2:'vow',3:'bay'})
  assert.deepEqual(cards(st).slice(-4,-1).map(c=>c.id), mix)
  load(st, 2)
  assert.deepEqual(st.campaign.tactics, {1:'arc',2:'echo',3:'arc'})
  load(st, 3)
  assert.deepEqual(st.campaign.tactics, {1:'arc',2:'echo',3:'arc'})
  assert.deepEqual(st.formations, ready.formations)
  restore(st)
}

// 保存、预览、换装三个方向均无共享引用。只读字段不会导致部分替换。
{
  const st = clone(ready)
  st.formations.reverse()
  assert(F.valid(st))
  load(st, 4)
  const before = clone(st.formations)
  st.campaign.mix[0] = 'wing2'
  st.campaign.tactics[1] = 'vow'
  assert.deepEqual(st.formations, before)
  assert.equal(F.list(st)[3].active, false)
  assert(F.store(st, 4, true))
  st.campaign.mix[0] = 'wing1'
  st.campaign.tactics[1] = 'echo'
  assert.equal(F.preview(st, 4).config.mix[0], 'wing2')
  assert.equal(F.preview(st, 4).cards[3].id, 's1v')
  Object.freeze(st)
  refused(st, () => F.store(st, 4, true))
  refused(st, () => F.clear(st, 1))
  Object.defineProperty(st.campaign, 'deck', { writable:false })
  refused(st, () => F.load(st, 3))
  Object.freeze(st.campaign)
  refused(st, () => F.load(st, 1))
  restore(st)
}

// 正式远征期间包括让局、跨局、结束但尚未入账时，全册可读不可改。
for (const [stage, master, slot] of [[3,false,4],[12,false,1],[20,true,2]]) {
  let st = clone(ready)
  load(st, slot)
  const saved = clone(st.formations), initial = F.preview(st, slot)
  const b = C.challenge(st, stage, () => 3, 0x9a2cd1 + stage, master)
  assert(b)
  assert.deepEqual([...b.player.hand,...b.player.pile].sort(), initial.cards.map(c=>c.id).sort())
  if (!master) assert(C.act(b, {type:'pass'}).length)
  for (;;) {
    const match = st.campaign.battle
    locked(st)
    assert.deepEqual(F.preview(st, slot), initial)
    assert.deepEqual(st.formations, saved)
    st = restore(st)
    if (match.phase === 'done') break
    const live = st.campaign.battle
    assert(C.act(live, C.hint(live)).length)
    stats.beats++
  }
  assert(C.finish(st.campaign))
  assert.equal(C.finish(st.campaign), null)
  load(st, 3)
  assert.deepEqual(st.formations, saved)
  restore(st)
}

// 巡夜、镜像、守港各有自己的开局票据，切换远征阵容不得改写这些记录。
{
  const st = clone(ready), rank = () => 1
  load(st, 4)
  assert(C.watchbook.begin(st, rank, 19))
  assert(C.league.begin(st, 3, 'spar', 42))
  const harbor = C.harbor.enter(st, 1, 75).view()
  const previous = clone([st.patrol, st.duels, st.harbor])
  load(st, 2)
  const r = restore(st)
  assert.deepEqual([r.patrol, r.duels, r.harbor], previous)
  assert(C.watchbook.resume(r, rank))
  assert(C.league.resume(r))
  assert.deepEqual(C.harbor.resume(r).view(), harbor)
}

// 导入和运行时共用同一套资格要求，拒绝进度、状态和未知字段混入阵容。
function bad(st, rows) {
  const s = { ...clone(st), formations:clone(rows) }, before = clone(s)
  assert.equal(F.valid(s), false, JSON.stringify(rows))
  assert.equal(F.preview(s, 1), null)
  assert.equal(F.load(s, 1), false)
  assert.equal(F.store(s, 1, true), false)
  assert.equal(F.clear(s, 1), false)
  assert.throws(() => A.read(JSON.stringify(s)))
  assert.throws(() => A.pack(s))
  assert.deepEqual(s, before)
  stats.rejected++
}
const record = { slot:1, team:[1,2], deck:'wing' }
for (const rows of [null, false, 1, {}, [], [null], [[]], [record, record],
  [1,2,3,4,5].map(slot=>({...record,slot})), [{team:[1,2],deck:'dawn'}],
  [{slot:1,team:[1,2]}], [{slot:1,deck:'dawn'}]]) bad(full, rows)
for (const change of [
  {slot:0}, {slot:5}, {slot:'1'}, {slot:1.5}, {team:[1,1]}, {team:[1]}, {team:[1,2,3]},
  {team:[1,'2']}, {team:[1,9]}, {deck:'unknown'}, {deck:{id:'dawn'}}, {deck:'__proto__'},
  {mix:[]}, {mix:null}, {mix:['wing1','tide2','tide0']}, {mix:['wing3','tide0','tide1']},
  {mix:['wing0','wing1','wing2']}, {mix:['wing0','tide0','nova1']},
  {tactics:{}}, {tactics:[]}, {tactics:{1:'base'}}, {tactics:{1:'s1a'}},
  {tactics:{3:'arc'}}, {tactics:{'01':'vow'}}, {team:[4,7],tactics:{4:'vow'}},
  {reserve:1}, {reserve:4,team:[1,4]}, {reserve:'4'}, {reserve:7}, {relic:13}, {relic:0},
  {duet:12}, {duet:23}, {relic:8,reserve:4}, {team:[2,3],duet:23,reserve:4},
  {team:[2,3],duet:23,relic:8}, {battle:null}, {level:99}, {xp:{}}, {cleared:30},
  {trophies:[30]}, {trim:20}, {title:'自定义文本'}, {seed:23}, {earned:[]}, {cards:[]}
]) bad(full, [{...record,...change}])
for (const change of [
  {team:[1,3]}, {tactics:{1:'echo'}}, {tactics:{1:'vow'}}, {tactics:{1:'arc'}},
  {deck:'cinder'}, {deck:'wing',mix}, {reserve:4}, {relic:8}
]) bad(account(), [{...record,deck:'dawn',...change}])
{
  const st = clone(full)
  st.homeward.find(x=>x.code===11).answers = []
  bad(st, [{...record,tactics:{1:'arc'}}])
  bad(st, [{...record,tactics:{2:'bay'}},{...record,slot:4,tactics:{1:'arc'}}])
  const noLevel = clone(full)
  noLevel.xp[4] = 69
  bad(noLevel, [{...record,reserve:4}])
  const invalid = clone(ready)
  invalid.campaign.reserve = 4 // 与当前出战重复
  refused(invalid, () => F.store(invalid, 3, true))
}

// 无须第三人代换。检查全部出发和目标顺序，以及切换后不再共享数组。
{
  const st = account(30, all)
  const teams = all.flatMap(a=>all.filter(b=>a!==b).map(b=>[a,b]))
  for (const target of teams) {
    st.formations = [{ ...record, team:target.slice() }]
    for (const source of teams) {
      st.campaign.team = source.slice()
      st.campaign.deck = 'wing'
      assert.equal(F.load(st,1), source !== target)
      assert.deepEqual(st.campaign.team, target)
      st.campaign.team.reverse()
      assert.deepEqual(st.formations[0].team, target)
      stats.transitions++
    }
  }
}
console.log('阵容册四槽、战斗锁、装备资格和存档通过', stats)
