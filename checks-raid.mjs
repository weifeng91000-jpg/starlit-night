// Capture exact web commands and local replies, then replay the same JSON in Godot.
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createContext,runInContext} from 'node:vm'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('.',import.meta.url))
const cases=new Set(), ops=new Set()
const env=createContext({capture(op,data,expected){
  ops.add(op)
  cases.add(JSON.stringify({op,data,expected}))
  return expected
}})
env.window=env
const src=readFileSync(join(root,'crusade.js'),'utf8')
runInContext(src.replace("globalThis.StarportRules?.('raid.' + name, data) ?? fallback(data)",
  "capture('raid.' + name, data, fallback(data))"),env)
const C=env.StarCrusade
for(const a of '火风月水光') for(const b of '火风月水光') C.engine.resolveElemReaction(a,b)
for(const stage of [...C.STAGES,C.ABYSS_TRIAL_STAGE]){
  for(const [i,squadIds] of [[4,3,11],[1,2,8],[9,7,6],[17,18,19],[12,13,14],[10,15,16],[5,20,8]].entries()){
    const b=C.engine.createBattle({squadIds,stage,levelFn:()=>stage.recLv+((i+1)%5),hardMode:i===2,
      preludeBuff:[null,'shred','lust'][i%3],abyssAffixKey:['standard','bare_vow','lust_mark','elem_spring'][i%4],
      relicFn:id=>C.CRUSADE_RELICS[id%C.CRUSADE_RELICS.length]})
    for(let turn=0;turn<95 && b.phase==='play';turn++){
      const move=C.engine.autoPickMove(b)
      C.engine.previewBattleMove(b,move)
      const result=C.engine.act(b,move,{deferEnemyTurn:true})
      assert.ok(result.ok)
      if(b.enemyTurnPending) C.engine.resolvePendingEnemyTurn(b,{grade:['perfect','guard','miss'][turn%3]})
    }
  }
}
assert.ok(ops.size>=14)
const tmp=mkdtempSync(join(tmpdir(),'raid-parity-'))
try{
  const path=join(tmp,'cases.json')
  writeFileSync(path,'['+[...cases].join(',')+']')
  const checked=spawnSync(process.env.GODOT_BIN||'godot',['--headless','--path',join(root,'godot'),'--script','res://checks/raid.gd','--',path],{encoding:'utf8',timeout:30000})
  if(checked.error)throw checked.error
  assert.equal(checked.status,0,checked.stderr)
  assert.ok(checked.stdout.includes('raid: '+cases.size+' matched'),checked.stderr)
  assert.ok(!checked.stderr.includes('SCRIPT ERROR'),checked.stderr)
  console.log('Godot 讨伐对照通过',ops.size,'类命令',cases.size,'个样本')
}finally{rmSync(tmp,{recursive:true,force:true})}
