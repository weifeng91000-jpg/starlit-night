// node test-mark-warning.mjs · 仅合成档案。规则接收公开牌表，不读取抽牌顺序。
import assert from 'node:assert/strict'
import { existsSync,readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
const here = new URL('.', import.meta.url)
const root = existsSync(new URL('campaign.js', here)) ? here : new URL('../../../outputs/scarlet-3d/',here)
globalThis.window = {}
for (const name of ['campaign','archive','summon']) await import(new URL(name+'.js',root))
const {Campaign:C, Archive:A, Pool} = window
delete globalThis.window
const {buildSync} = createRequire(new URL('package.json',root))('esbuild')
const bundle = buildSync({
  stdin:{contents:readFileSync(new URL('engine/mark-warning.ts',here),'utf8'),loader:'ts',
    sourcefile:'mark-warning.ts',resolveDir:fileURLToPath(new URL('engine/',root))},
  bundle:true, platform:'node', format:'esm', write:false
})
const {markWarning} = await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const {compete} = await import(new URL('tests/engine/marks.mjs',root))

const clone = structuredClone
const base = A.read(JSON.stringify({
  v:2, pool:{...Pool.initial(),owned:[1,2,3,4,5,6,7,8]}, campaign:{...C.initial(),cleared:30},
  trained:{4:true,5:true,6:true,7:true,8:true}
})).state
for (const [venue,id,last,page] of [[8,1,11,11],[13,1,16,16],[18,1,21,21],[32,2,33,35],[38,3,39,41]]) {
  base.dawns[id]=base.battles[id]=true
  base.endings[last]={id,last,venue,page,support:id===1?2:1,flags:{},picked:{}}
}
for (const duet of [12,13,23]) assert(C.duets.remember(base,duet,Math.floor(duet/10)).first)

function outfit(key,{mix,relic,reserve,duet,tactics={}}={}) {
  const st=clone(base),p=st.campaign
  p.team=[...key.slice(0,2)].map(Number)
  assert(C.equipDeck(p,key.slice(2),mix))
  if(relic) assert(C.equipRelic(st,relic))
  if(reserve) assert(C.equipReserve(st,reserve))
  if(duet) assert(C.duets.equip(st,duet))
  for (const [id,skill] of Object.entries(tactics)) assert(C.equip(st,+id,skill))
  const resumed=A.read(A.pack(st)).state
  assert.deepEqual(resumed,st)
  return resumed
}
const warning=(st,n)=>markWarning(C,st.campaign,C.stages[n-1])
const rare=['dawn0','tide0','tide1']
const wind={mix:['dawn1','cinder0','cinder2'],relic:38}
const negatives=[
  [1,'37dawn'],                        // 敌方只有火、光，能克制它们的只有焰信
  [3,'13dawn'], [3,'13cinder'], [3,'13dawn',{relic:8}],
  [7,'24dawn'], [7,'24dawn',{relic:18}], // 一张月牌最多穿盾一次
  [8,'12tide'], [8,'12tide',{duet:12}], [8,'12tide',{relic:18}],
  [10,'24tide',{relic:13}],            // 落珠被换，只有映海能克制敌方的水、月
  [10,'24tide',{reserve:5}],
  [11,'37dawn',wind],[15,'37dawn',wind],
  [16,'16tide',{mix:['tide0','glass0','glass2']}],
  [17,'23dawn'], [17,'23dawn',{tactics:{3:'vow'}}], [17,'23cinder',{relic:38}],
  [20,'12tide'], [20,'13tide'], [20,'12tide',{relic:8}],
  [22,'13cinder'], [22,'37cinder'],     // 含三局等级盾仍只有 24 / 25
  [26,'16tide'],
  [27,'12dawn',{mix:rare}]
]
let attempts=0,earned=0
for(const [n,key,loadout] of negatives){
  const st=outfit(key,loadout),before=clone(st)
  const text=warning(st,n)
  assert.equal(typeof text,'string')
  assert(text.length>0&&text.length<60,n+' '+key)
  assert.deepEqual(st,before)
  for(let seed=1;seed<=6;seed++) {
    const b=C.challenge(st,n,()=>3,seed)
    assert(b)
    assert.equal(warning(st,n),'')
    while(b.phase!=='done') assert(C.act(b,C.hint(b)).length)
    const proof=C.marks.read(n,C.review(b))
    assert(proof&&!proof.done,n+' '+key+' '+seed)
    assert.equal(C.finish(st.campaign).seal,undefined)
    attempts++
  }
}

// 配置刚好越过上限。每一条都实际获胜且由 Campaign.finish 发印。
const witnesses=[
  [1,'37nova',{relic:32},107689355],
  [3,'13dawn',{relic:32},1186672631], // 票根 5 + 水连携 3
  [7,'24tide',{},3828798836],
  [7,'24glass',{},196330738],
  [8,'12tide',{relic:38},75388070],
  [8,'12tide',{reserve:7},1053143083],
  [8,'12dawn',{duet:12},1257374083],
  [10,'24tide',{},416796505],
  [10,'24tide',{reserve:6},692178734],
  [16,'16tide',{},1790596649],
  [17,'23dawn',{relic:18},530162706],
  [17,'23dawn',{tactics:{3:'echo'}},530162706],
  [20,'13tide',{relic:8},1161078217],
  [20,'12wing',{},1161078217],
  [20,'23dawn',{duet:23},2099160439],
  [22,'13cinder',{relic:32},488119177],
  [22,'13cinder',{duet:13},2302509810],
  [22,'13cinder',{relic:8},39620494],
  [22,'13cinder',{reserve:6},3273290224],
  [22,'37cinder',{relic:32},1871807667],
  [26,'16dawn',{},2132542085],
  [27,'12dawn',{mix:rare,tactics:{1:'echo'}},1052171617],
  [27,'12dawn',{mix:rare,reserve:4},3488675584],
  [27,'12dawn',{mix:rare,relic:38},1052171617],
  [27,'13dawn',{duet:13},938125313]
]
for(const [n,key,loadout,seed] of witnesses){
  const st=outfit(key,loadout)
  assert.equal(warning(st,n),'',n+' '+key+' '+JSON.stringify(loadout))
  const b=C.challenge(st,n,()=>3,seed)
  while(b.phase!=='done')assert(C.act(b,C.hint(b)).length)
  const proof=C.marks.read(n,C.review(b))
  assert(proof.done,n+' '+key+' '+seed)
  assert.equal(C.finish(st.campaign).seal,n,n+' '+key)
  assert.equal(warning(st,n),'')
  earned++
}

// 三十个既有实战过印样例全部应当保持沉默，包含全章推进中的新账号。
{
  const st=clone(base),p=st.campaign
  p.cleared=0
  for(let n=1;n<=30;n++){
    const b=compete(C,st,n)
    const before={...p,battle:null}
    assert.equal(markWarning(C,before,C.stages[n-1]),'')
    assert(C.marks.read(n,C.review(b)).done)
    assert.equal(C.finish(p).seal,n)
    earned++
  }
}

// 只在当前可挑战的普通地图出现，不改变存档，也不影响已达标的关卡。
{
  assert.equal(C.bonus([1,3],()=>100),2)
  const p=outfit('13tide').campaign,s=C.stages[19]
  assert(markWarning(C,p,s))
  for (const other of [...C.masters,{...s,tier:'spar'},{...s,light:[]},{...s,cards:s.cards.slice(1)},null])
    assert.equal(markWarning(C,p,other),'')
  for (const partial of [{cleared:18},{battle:{}},{seals:[20]},{team:[1]},{deck:''}])
    assert.equal(markWarning(C,{...p,...partial},s),'')
  assert(markWarning(C,{...p,cleared:19},s))
  assert.equal(markWarning(C,{...p,team:[3,1]},s),markWarning(C,p,s))
}
console.log('星印上限通过，'+negatives.length+' 种不足配装、'+attempts+' 场复核、'+earned+' 场实战获印。')
