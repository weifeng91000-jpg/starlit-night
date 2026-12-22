// Same conditions as the original 73bbe58 benchmark: each trio in ascending ID
// order once, at the chapter boss's recommended level; no extra combat aids.
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createContext,runInContext} from 'node:vm'
const env = createContext({})
env.window = env
runInContext(readFileSync(new URL('crusade.js',import.meta.url),'utf8'),env)
const {engine, STAGES, heroById} = env.StarCrusade
const battle = (stage, squadIds) => engine.createBattle({stage,squadIds,levelFn:()=>stage.recLv})

test('普通战术压制只拦截未破盾的非弱点直伤，异色引爆与击破均可解除',()=>{
  const b = battle(STAGES[11],[1,2,3])
  const target = b.enemies[1]
  engine.selectTarget(b,1)
  target.toughness = 5
  target.elemMark = null
  const forecast = move => engine.previewBattleMove(b,move).targets.find(t=>t.isMain)
  assert.equal(forecast('basic').resistance,45)
  target.elemMark = '水'
  assert.equal(forecast('skill').resistance,0)
  target.elemMark = null
  target.toughness = 1
  b.overdrive = true
  assert.equal(forecast('skill').resistance,0)
  assert.ok(forecast('skill').willBreak)
  target.toughness = 5
  b.activeIdx = 1
  assert.equal(forecast('basic').resistance,0)
  target.broken = true
  b.activeIdx = 0
  assert.equal(forecast('basic').resistance,0)
})

test('后期单体攻击追击有效生命最低的目标，守护在场时拦截',()=>{
  for(const guardian of [false,true]){
    const b = battle(STAGES[11],[1,3,guardian?8:4])
    const [front,leader] = b.enemies
    front.hp = 0
    leader.intent = {key:'strike',aoe:false,mult:1,label:'单体'}
    b.allies[0].hp = 800
    b.allies[1].shield = 999
    const health = b.allies.map(a=>a.hp)
    engine.resolvePendingEnemyTurn(b,{grade:'miss'})
    assert.equal(b.allies[0].hp<health[0],!guardian)
    assert.equal(b.allies[2].hp<health[2],guardian)
  }
})

test('普通首领编队回归：完整遍历每关 1,140 组，检查相克、队友分工与自动推图难度',()=>{
  for(const stage of STAGES.filter(s=>[3,6,9,12].includes(s.id))){
    let wins = 0
    let total = 0
    const profiles = {}
    for(let i=1;i<19;i++) for(let j=i+1;j<20;j++) for(let k=j+1;k<=20;k++){
      const squad = [i,j,k]
      const b = battle(stage,squad)
      for(let turn=0;turn<95 && b.phase==='play';turn++) {
        const result = engine.act(b,engine.autoPickMove(b))
        assert.ok(result.ok)
      }
      assert.ok(['win','lose'].includes(b.phase))
      const covered = new Set(squad.map(n=>heroById(n).element).filter(e=>stage.weak.includes(e))).size
      const protectedTeam = b.allies.some(a=>['治愈','守护'].includes(a.hero.role))
      const key = covered + (protectedTeam?'with':'without')
      const group = profiles[key] ||= {wins:0,n:0}
      group.n++
      total++
      if (b.phase==='win') {wins++; group.wins++}
    }
    console.log(stage.code,wins+'/'+total,stage.id===12?JSON.stringify(profiles):'')
    assert.equal(total,1140)
    if(stage.id===3) assert.ok(wins/total>=.95)
    if(stage.id===12) {
      assert.ok(wins/total>.35 && wins/total<.8)
      const rate = key=>profiles[key].wins/profiles[key].n
      assert.ok(rate('3with')>rate('1with')+.10)
      assert.ok(rate('2with')>rate('2without')+.20)
    }
  }
})
