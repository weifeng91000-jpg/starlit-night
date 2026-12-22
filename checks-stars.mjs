// Deterministic JS/Godot replay with the same game inputs, no player storage.
import assert from 'node:assert/strict'
import {createContext,runInContext} from 'node:vm'
import {mkdtempSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
let commands=[],results,ptr=0
const plain=x=>JSON.parse(JSON.stringify(x))
function session(){
  const env=createContext({StarportRules(name,p){
    if(!name.startsWith('stars.'))return
    const pair=plain([name,p])
    if(!results){commands.push(pair);return}
    assert.deepEqual(pair,commands[ptr])
    return results[ptr++]
  }})
  env.window=env
  runInContext(readFileSync('crusade.js','utf8'),env)
  const C=env.StarCrusade, data=[],st={pool:{owned:[1,2],copies:{},tickets:500},bonds:{},xp:{}},cs=C.freshState()
  C.pickStarterCompanion(st,cs,8)
  cs.cleared=[1]
  for(const stage of C.STAGES){
    data.push(C.lootPlan(stage,true,cs,[8]))
    data.push(C.lootPlan(stage,false,{outfits:[stage.unlockOutfit.art],videos:[stage.unlockVideo?.key||'']},[8]))
  }
  for(const item of ['',...C.CRUSADE_RELICS.map(r=>r.id)]){
    for(const id of [8,2])data.push(C.equipRelic(st,cs,id,item).ok,{...cs.equippedRelics})
  }
  for(let x=0;x<100;x++){
    const [r]=C.summonExpanded(st,cs,1,()=>x/100,true)
    data.push([r.hero.id,r.hero.rank])
  }
  let seed=99
  const rng=()=>((seed=seed*16807%2147483647)-1)/2147483646
  for(let i=0;i<15;i++){
    data.push(C.nextOdds(st,cs))
    data.push(C.summonExpanded(st,cs,10,rng).map(r=>[r.hero.id,r.isNew]),cs.srStreak,cs.noUR)
    C.autoBestSquad(st,cs,C.STAGES[i%12])
    data.push([...cs.squad])
  }
  cs.gifts=100
  for(const hero of C.ROSTER){
    for(let j=0;j<4;j++)data.push(C.giftIncense(st,cs,hero.id).bond)
    data.push(C.pickHeroTryst(st,cs,hero.id).bond)
    for(let level=1;level<=30;level++)data.push(C.levelStats(hero,level,C.CRUSADE_RELICS[level%8]))
  }
  for(const stage of C.STAGES)for(const hard of [false,true])for(const abyss of [false,true])for(const alive of [true,false]){
    data.push(C.rewardPlan({id:stage.id,cleared:cs.cleared,abyss,hard,boss:!!stage.isBoss,xp:stage.xp,tickets:stage.rewardTickets,
      bonusGifts:1,bonusTickets:1,mult:1.25,alive,round:stage.id}))
  }
  return plain([...data,cs,st])
}
const dir=mkdtempSync(join(tmpdir(),'eclipse-'))
try {
  const expected=session(),source=join(dir,'in.json'),dest=join(dir,'out.json')
  writeFileSync(source,JSON.stringify(commands))
  const r=spawnSync(process.env.GODOT_BIN||'godot',['--headless','--path','godot','--script','res://checks/gameplay.gd','--',source,dest],{encoding:'utf8',timeout:30000})
  assert.ok(r.status===0&&!/ERROR/.test(r.stderr),r.stderr+r.stdout)
  results=JSON.parse(readFileSync(dest,'utf8'))
  const got=session()
  assert.equal(ptr,commands.length)
  got.forEach((x,i)=>assert.deepEqual(x,expected[i],'sample '+i+' '+JSON.stringify([x,expected[i]]).slice(0,160)))
  console.log('Godot · 星蚀祈愿、阵容、培养与奖励通过',ptr,'条命令')
}finally{rmSync(dir,{force:true,recursive:true})}
