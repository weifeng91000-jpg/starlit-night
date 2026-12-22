import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
globalThis.window={}
await import('./campaign.js')
const C=window.Campaign
const rows=[]
let input,combat
globalThis.StarportRules=(op,data)=>{if(op==='combat.resolve')combat=structuredClone(data)}
window.StarBattle={settle(frame){input=structuredClone(frame)}}
const pairs=[[1,2],[2,3],[3,1],[4,5],[6,7],[8,2],[7,3],[5,8]]
const levels=[...C.stages.map(s=>[s.id,false]),...[5,10,15,20,25,30].map(id=>[id,true])]
for(const [id,master] of levels) for(const [i,team] of pairs.entries()){
 const p={pool:{owned:[1,2,3,4,5,6,7,8]},campaign:{...C.initial(),cleared:30,team,deck:C.decks[i%7].id}}
 const b=C.challenge(p,id,()=>3,id*191+i+41,master)
 assert.ok(b)
 while(b.phase!=='done'){
  if(b.phase==='play')for(let j=0;j<b.player.hand.length;j++){
   for(const boost of b.player.energy===3?[true,false]:[false]){
    input=combat=null
    const expected=C.preview(b,j,boost)
    assert.ok(input)
    assert.ok(combat)
    rows.push(JSON.stringify({input,combat,expected}))
   }
  }
  assert.ok(C.act(b,C.hint(b)).length)
 }
}
const tmp=mkdtempSync(join(tmpdir(),'starport-gd-')), data=join(tmp,'frames.jsonl')
try {
 writeFileSync(data,rows.join('\n')+'\n')
 console.log('30 关、6 传奇的原版结算对照',rows.length)
 const p=spawnSync(process.env.GODOT_BIN||'godot',['--headless','--log-file',join(tmp,'godot.log'),'--path','godot','--script','res://checks/verify.gd','--',data],{encoding:'utf8',timeout:60000})
 if(p.error)throw p.error
 console.log(p.stdout)
 if(p.stderr)console.warn(p.stderr.slice(0,1500))
 assert.equal(p.status,0)
 assert.match(p.stdout,/passed \/ 0 failed/)
 assert.doesNotMatch(p.stderr,/SCRIPT ERROR/)
}finally{rmSync(tmp,{recursive:true,force:true})}
