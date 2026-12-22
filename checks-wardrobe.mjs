// Check the JSON boundary against all seven illustrations and the actual skin packets.
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,readFileSync,rmSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {createContext,runInContext} from 'node:vm'
import {bundle,game} from './tests/engine/support.mjs'
process.chdir(game)
const env=createContext({})
env.window=env
for(const f of ['gestures','tryst','touch','motion'])
  runInContext(readFileSync(f+'.js','utf8'),env)
const W=runInContext('Wardrobe',env)
const {wardrobe}=await import('data:text/javascript;base64,'+Buffer.from(bundle('stage/model.js',{format:'esm'})).toString('base64'))
const samples=[]
function check(op,data,expected){samples.push({op:'wardrobe.'+op,data,expected})}
for(const id of [1,2,3]){
  for(const look of ['field','night','gala','unknown'])for(const won of [true,false])
    check('available',{id,look,won},W.available({battles:{1:won}},id,look))
  for(const look of W.keys(id)){
    check('parts',{id,look},wardrobe(id,look))
    for(const variant of ['portrait','wide']){
      const box=W.picture(x=>x,id,look,variant).match(/viewBox="([^"]+)"/)[1].split(' ').map(Number)
      const p=env.Companion.poseFor(id,look,box)
      const {zones,ears,extra}=p
      for(const [x,y] of [...zones,...p.eyes,p.lip,...(ears||[]),extra||[0,0],[0,box[3]],p.arm.slice(4)])
        check('hit',{x,y,zones,ears,extra,headY:p.head[1]},env.Companion.hit(p,x,y))
    }
    for(const zone of [0,1,2,3,4,5])for(const turn of [0,1,2]){
      const armed=zone===3&&look==='field'
      const clip=['nod','lean','turn','wave','bow','sway'][zone]
      assert.ok(env.MotionTracks.clips[clip])
      check('react',{look,zone,turn},{line:turn%2+1,clip,speed:[1.56,1.08,1,1.12,1,1][zone],
        sound:zone===0||zone===5?'magic':'page',
        act:armed?'weapon':['head','cheek','shoulder','offer','heart','waist'][zone],
        mood:armed?'focus':['surprise','wink','smile','smile','shy','laugh'][zone]})
    }
    for(const age of [0,4.79,4.8])for(const turn of [0,1])
      check('visitor',{look,age,turn,act:'familiar'},age<4.8?
        {tease:true,line:turn,mood:turn?'wink':'laugh'}:
        {tease:false,line:look==='gala'?2:look==='night'?1:0,mood:'smile'})
  }
  check('camera',{id,lens:'face'},id===3?[1.573,.72]:[1.56,.586])
  check('camera',{id,lens:'mid'},id===3?[1.344,1.25]:[1.329,1.12])
  check('camera',{id,lens:'full',act:'weapon'},[1.128,2.67])
}
for(const [mesh,x,y,zone] of [['Ear',0,1.4,0],['face',0,1.4,1],['body',.2,1.41,2],['body',-.6,1.4,3],['coat',.1,1.19,4],['body',0,.9,5]])
  check('mesh',{mesh,x,y},zone)
const dir=mkdtempSync(join(tmpdir(),'wardrobe-'))
try{
  const path=join(dir,'data.json')
  writeFileSync(path,JSON.stringify(samples))
  const result=spawnSync(process.env.GODOT_BIN||'godot',['--headless','--log-file',join(dir,'check.log'),'--path','godot','--script','res://checks/wardrobe.gd','--',path],{encoding:'utf8',timeout:10000})
  if(result.error)throw result.error
  assert.equal(result.status,0,result.stdout+result.stderr)
  assert.doesNotMatch(result.stderr,/SCRIPT ERROR/)
  assert.ok(result.stdout.includes('wardrobe: '+samples.length))
  console.log('原画触点、表情、动作、装扮和取景通过',samples.length,'项检查')
}finally{rmSync(dir,{recursive:true,force:true})}
