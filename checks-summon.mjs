// Compare Godot's JSON wire format with the lightweight host on the same rolls.
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
globalThis.window={}
await import('./summon.js')
await import('./runtime.js')
const {initial,draw,odds}=window.Pool
const {tier}=window.StarRuntime.folio.collection
const rows=[], expected=[]
function sample(op,data,want){
  rows.push(JSON.stringify({op:'summon.'+op,data}))
  expected.push(structuredClone(want))
}
let draws=0
function batch(start,rolls){
  const pool=structuredClone(start)
  const n=rolls.length/2
  draws+=n
  let i=0
  const entries=draw(pool,n,()=>rolls[i++])
  sample('draw',{pool:start,rolls},{pool,entries})
  const state=structuredClone(start)
  sample('odds',state,odds(state))
  return pool
}
batch(initial(),[0,0])
sample('draw',{pool:initial(),rolls:[0,0,0,0]},null)
for(let mask=0;mask<64;mask++){
  for(const rates of [initial().rates,{UR:100,SSR:0,SR:0},{UR:0,SSR:0,SR:100},{UR:0.01,SSR:78.99,SR:21}]){
    const pool={...initial(),tickets:20,rates}
    for(let i=0;i<6;i++)if(mask & (1<<i))pool.owned.push(i+3)
    for(const pick of [0,.05,.35,.9999999999999999])batch(pool,[pick,pick])
  }
}
let seed=194
const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32)
let pool={...initial(),tickets:1000,quick:true}
for(let i=0;i<100;i++){
  if(i===50)pool.rates={UR:0,SSR:0,SR:100}
  pool=batch(pool,Array.from({length:20},rng))
}
for(const owned of [false,true])for(const trained of [false,true])for(const crowned of [false,true])
  for(const copies of [0,1,2,3])for(const level of [1,2]){
    const card={owned,trained,crowned,copies,level}
    sample('tier',card,tier(card))
  }
sample('validate',{rates:{UR:0.01,SSR:2.99,SR:97}},true)
for(const rates of [null,{}, {UR:5.001,SSR:29.999,SR:65},{UR:5,SSR:29.99,SR:65},{UR:null,SSR:0,SR:100}])
  sample('validate',{rates},false)
sample('receipt',{rows:[{id:3,rank:'SSR',fresh:true},{id:4,rank:'UR',fresh:false},{id:3,rank:'SSR',fresh:false},{id:4,rank:'UR',fresh:false}],totals:{3:30,4:125}},
  {counts:{SR:0,SSR:2,UR:2},fresh:1,best:1,xp:90,progress:[{xp:0,previous:0},{xp:95,previous:65},{xp:30,previous:0},{xp:125,previous:95}]})
const tmp=mkdtempSync(join(tmpdir(),'starport-draw-'))
try{
  const input=join(tmp,'in'), output=join(tmp,'out')
  writeFileSync(input,rows.join('\n')+'\n')
  const p=spawnSync(process.env.GODOT_BIN||'godot',['--headless','--log-file',join(tmp,'godot.log'),'--path','godot','--script','res://checks/summon.gd','--',input,output],{encoding:'utf8',timeout:60000})
  if(p.error)throw p.error
  assert.equal(p.status,0,p.stderr)
  assert.doesNotMatch(p.stderr,/SCRIPT ERROR/)
  const actual=readFileSync(output,'utf8').trim().split('\n').map(s=>JSON.parse(s))
  assert.equal(actual.length,expected.length)
  actual.forEach((item,i)=>{
    if(item?.rates){
      for(const k of ['UR','SSR','SR'])assert.ok(Math.abs(item.rates[k]-expected[i][k])<1e-7,rows[i])
    }else assert.deepEqual(item,expected[i],rows[i])
  })
  // Test a real Godot reply on a disposable trial, plus a failed bridge retry.
  const trial={...initial(),tickets:Infinity}
  globalThis.StarportRules=(op,{pool})=>{
    assert.equal(op,'summon.draw')
    assert.equal(pool.tickets,1)
    return actual[0]
  }
  assert.deepEqual(draw(trial,1,()=>0),actual[0].entries)
  assert.equal(trial.tickets,Infinity)
  globalThis.StarportRules=()=>undefined
  let calls=0
  draw(trial,10,()=>{calls++;return .999})
  assert.equal(calls,20)
  assert.equal(trial.draws,11)
  console.log('Godot 召唤与珍藏卡对照通过',rows.length,'组，',draws,'抽')
}finally{rmSync(tmp,{recursive:true,force:true})}
