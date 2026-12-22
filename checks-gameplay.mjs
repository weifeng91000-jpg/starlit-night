// Exercise the existing DOM scenarios twice, first recording unique commands,
// then serving real Godot responses. Any unexpected call is a failure.
import { runInNewContext } from 'node:vm'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'

process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const tmp = mkdtempSync(join(tmpdir(),'starport-romance-'))
const source = join(tmp,'requests.json'), dest = join(tmp,'responses.json')
const commands = new Map(), answers = new Map()
async function exercise(replay) {
  globalThis.StarportRules = (op, data) => {
    if (!/^(story|trial|journey|combat|wardrobe|summon)\./.test(op)) return
    const key = JSON.stringify([op,data], (_,v) =>
      v && typeof v === 'object' && !Array.isArray(v)
        ? Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])) : v)
    if (!replay) { commands.set(key, [op,structuredClone(data)]); return }
    assert.ok(answers.has(key), 'unexpected story command '+key.slice(0,120))
    return structuredClone(answers.get(key))
  }
  function verify(op, payload, expected) {
    const result=globalThis.StarportRules(op,payload)
    if(replay)assert.deepEqual(result,expected,op)
  }
  for(const [kind,base,tickets] of [['spar',20,1],['draft',30,1],['crown',40,2],['harbor',45,2]]){
    for(const win of [true,false])for(const first of [false,true]){
      verify('journey.event',{kind,win,first},{win,first:win&&first,xp:win?(first?base:12):0,
        tickets:win&&first?tickets:0,bond:+(win&&first)})
    }
  }
  for(let wins=0;wins<=3;wins++)for(let fresh=0;fresh<=2;fresh++){
    const bonus=fresh===2?2:0
    verify('journey.patrol',{wins,lamps:6,fresh,total:8},{tickets:Math.max(0,wins-1)+bonus,xp:wins*12,bond:+(wins>=2),bonus})
  }
  const cards=['火','月','光'].map(element=>({element,power:5}))
  verify('combat.draft',{offer:cards,mine:['光'],theirs:['月']},2)
  verify('combat.draft',{offer:cards.slice(0,2),mine:['光'],theirs:['火']},1)
  const fleet=(a,b,s=0)=>({towers:[{hp:a,shield:s},{hp:b,shield:0}]})
  for(const [beat,player,enemy,winner] of [
    [5,fleet(2,0),fleet(7,7),null],[5,fleet(2,0),fleet(0,0),'player'],
    [9,fleet(1,1),fleet(15,0),'player'],[9,fleet(2,3),fleet(4,4),'enemy'],
    [9,fleet(1,3,1),fleet(2,2),'player'],[9,fleet(1,3),fleet(2,2),'draw']]){
    verify('combat.harbor',{beat,player,enemy},{winner})
  }
  verify('combat.harbor',{beat:5,player:fleet(0,0),enemy:fleet(0,0),tiebreak:{player:1,enemy:2}},{winner:'enemy'})
  for (const scenario of ['story','afterhours','practice','firstplay']) await import('./test-'+scenario+'.mjs?replay='+replay)
  const env = { StarportRules:globalThis.StarportRules }
  env.window = env
  runInNewContext(readFileSync('campaign.js','utf8'), env)
  const duets = env.Campaign.duets
  for (const id of duets.ids) {
    const [a,b] = duets.crew(id)
    const st = {campaign:{cleared:4},pool:{owned:[a,b]}}
    assert.equal(duets.open(st,id),false)
    st.campaign.cleared = 5
    assert.equal(duets.open(st,id),true)
    assert.equal(duets.remember(st,id,a).first,true)
    assert.equal(duets.remember(st,id,b).first,false)
    assert.equal(duets.remember(st,id,b).fresh,false)
    assert.equal(st.bonds[a],3)
    assert.equal(st.bonds[b],3)
  }
}
try {
  await exercise(false)
  writeFileSync(source, JSON.stringify([...commands.values()]))
  const run = spawnSync(process.env.GODOT_BIN || 'godot', ['--headless','--log-file',join(tmp,'godot.log'),'--path','godot',
    '--script','res://checks/gameplay.gd','--',source,dest],{encoding:'utf8',timeout:30000})
  if (run.error) throw run.error
  assert.equal(run.status,0,run.stderr.slice(0,1000))
  assert.doesNotMatch(run.stderr,/SCRIPT ERROR/)
  const results = JSON.parse(readFileSync(dest))
  assert.equal(results.length, commands.size)
  let i=0
  for (const key of commands.keys()) answers.set(key,results[i++])
  console.log('GDScript commands', new Set([...commands.values()].map(v=>v[0])).size)
  await exercise(true)
  console.log('Godot · 主线、夜游、试炼、远征与存读档', answers.size,'条命令通过')
} finally {
  delete globalThis.StarportRules
  rmSync(tmp,{recursive:true,force:true})
}
