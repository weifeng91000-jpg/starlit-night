import {test} from 'node:test'
import {readFileSync} from 'node:fs'
import {createContext,runInContext} from 'node:vm'
import assert from 'node:assert/strict'
const env=createContext({})
env.window=env
for(const f of ['archive','summon','crusade']) runInContext(readFileSync(new URL(f+'.js',import.meta.url),'utf8'),env)
const {Archive:A,StarCrusade:C,Pool}=env
function start(id=8){
  const st={v:2,pool:Pool.initial(),xp:{},bonds:{},crusade:C.freshState()}
  st.pool.tickets=200
  const cs=st.crusade
  assert.equal(C.pickStarterCompanion(st,cs,id).ok,true)
  return {st,cs}
}
test('首抽和普通抽的每个百分区间、两种保底重叠和试抽隔离',()=>{
  const {st,cs}=start()
  const initial=JSON.stringify(st)
  const ranks={UR:0,SSR:0,SR:0}
  for(let i=0;i<100;i++){
    const r=C.summonExpanded(st,cs,1,()=>(i+.5)/100,true)[0]
    ranks[r.hero.rank]++
  }
  assert.deepEqual(ranks,{UR:6,SSR:32,SR:62})
  assert.equal(initial,JSON.stringify(st))
  const [first]=C.summonExpanded(st,cs,1,()=>0)
  assert.equal(first.hero.rank,'UR')
  cs.noUR=9;cs.srStreak=9
  const before=JSON.stringify(st)
  const trial=C.summonExpanded(st,cs,10,()=>.99,true)
  assert.equal(before,JSON.stringify(st))
  assert.equal(trial[0].hero.rank,'SSR')
  assert.equal(trial[9].hero.rank,'SR')
  const draw=C.summonExpanded(st,cs,10,()=>.99)
  assert.deepEqual(draw,trial)
  assert.equal(C.summonExpanded(st,cs,1,()=>.99)[0].hero.rank,'UR')
  assert.equal(cs.noUR+cs.srStreak,0)
  assert.equal(st.pool.tickets,188)
  assert.equal(cs.draws,12)
  assert.equal(C.summonExpanded(st,cs,189).length,0)
})
test('三名初始角色均能在一级单人首战中获胜',()=>{
  for(const id of C.STARTER_IDS){
    const {st,cs}=start(id)
    const b=C.engine.createBattle({squadIds:cs.squad,stage:C.STAGES[0],levelFn:()=>1})
    for(let i=0;i<30&&b.phase==='play';i++)assert.ok(C.engine.act(b,C.engine.autoPickMove(b)).ok)
    assert.equal(b.phase,'win','starter '+id)
    assert.equal(C.allOwnedIds(st,cs).length,1)
  }
})
test('二十人、全关卡及装扮导出再导入，防止坏档和旧页面写穿',()=>{
  const {st,cs}=start()
  let current=st, raw
  C.bindProfile(()=>current,()=>{raw=A.pack(current);return true})
  C.applyReviewAction('unlock-all',st,cs)
  C.summonExpanded(st,cs,10,()=>.65)
  C.setWardrobe3d(4,'bunny')
  const {state,summary}=A.read(raw)
  assert.equal(summary.raid.owned,20)
  assert.equal(summary.raid.cleared,12)
  assert.equal(summary.raid.draws,10)
  assert.equal(state.crusade.wardrobe3d[4],'bunny')
  assert.deepEqual(state.crusade,st.crusade)
  current=state
  assert.equal(C.saveState(cs),false)
  for(const delta of [{videos:['v7']},{squad:[1,1]},{srStreak:10},{noUR:20},{equippedRelics:{1:'oops'}},{owned:[21]}]){
    assert.throws(()=>A.pack({...st,crusade:{...cs,...delta}}))
  }
})
test('逐角色下一抽公示含未收录优先，双保底和全收集时总和仍为 100%',()=>{
  const {st,cs}=start()
  for(const all of [false,true]){
    if(all)cs.crusadeRoster=C.ROSTER.map(h=>h.id)
    for(const [noUR,srStreak,totals] of [[0,0,[6,32,62]],[9,9,[6,94,0]],[19,9,[100,0,0]]]){
      Object.assign(cs,{noUR,srStreak})
      const {ranks,heroes}=C.nextOdds(st,cs)
      assert.deepEqual(Object.values(ranks),totals)
      for(const rank of ['UR','SSR','SR']){
        const chance=heroes.filter(h=>h.rank===rank).reduce((s,h)=>s+h.chance,0)
        assert.ok(Math.abs(chance-ranks[rank])<1e-8)
      }
      assert.equal(heroes.find(h=>h.id===8).chance,ranks.SR*(all?1:.25)/8)
    }
  }
})
