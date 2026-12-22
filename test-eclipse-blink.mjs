import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import vm from 'node:vm'

const source=readFileSync(new URL('./blink.js',import.meta.url),'utf8')
function rig(){
  let frame, disconnected=false
  const layers=[], ticks=[]
  const ctx=new Proxy({createLinearGradient(){return {addColorStop(){}}}},{
    get(obj,k){return obj[k] ?? ((...args)=>ticks.push([k,...args]))}
  })
  const env={
    Math:Object.assign(Object.create(Math),{random:()=>0}),
    performance:{now:()=>0},
    requestAnimationFrame(f){frame=f;return 1},
    cancelAnimationFrame(){frame=null},clearTimeout(){},setTimeout(){return 1},
    ResizeObserver:class{observe(){}disconnect(){disconnected=true}},
    getComputedStyle(){return {objectFit:'cover',objectPosition:'50% 50%'}},
    document:{createElement:()=>({style:{},getContext:()=>ctx,setAttribute(){},remove(){this.removed=true}}),
      addEventListener(){},removeEventListener(){}}
  }
  vm.runInNewContext(source,{...env,window:env})
  return {blink:env.StarBlink,layers,ticks,ctx,frame:t=>frame(t),clean:()=>disconnected&&!frame}
}

test('Eyelids close, hold a full seal and ease open with no overshoot',()=>{
  const {beat}=rig().blink
  for(const t of [-1,0,224,300])assert.equal(beat(t),0)
  for(const t of [72,95,111])assert.equal(beat(t),1)
  for(let t=1;t<=224;t++)assert.ok(t<=72?beat(t)>=beat(t-1):beat(t)<=beat(t-1))
})

test('Ensemble blink follows cropped image coordinates and disposes on exit',()=>{
  const {blink,layers,ticks,frame,clean}=rig()
  const image={parentElement:{},complete:true,isConnected:true,naturalWidth:1344,naturalHeight:756,
    clientWidth:1200,clientHeight:756,offsetLeft:0,offsetTop:0,clientLeft:0,clientTop:0,
    after(layer){layers.push(layer)},addEventListener(){},removeEventListener(){}}
  const effect=blink.mount(image,null,true)
  frame(1010)
  assert.equal(layers.length,4)
  assert.equal(layers[0].style.left,'199px')
  assert.equal(layers.filter(item=>item.style.display==='block').length,1)
  assert.equal(ticks.filter(item=>item[0]==='fill').length,4)
  frame(1160)
  assert.equal(layers[0].style.display,'none')
  effect.dispose()
  assert.ok(clean()&&layers.every(item=>item.removed))
})

test('Starter eyes use individual curves and only painted atlas eyes request image stamps',()=>{
  const {blink,ticks,ctx}=rig()
  for(const entry of Object.values(blink.handDrawn))blink.stamp(ctx,null,entry,1,0,0,entry[4],entry[5])
  assert.equal(ticks.filter(([name])=>name==='transform').length,6)
  const entry=[1024,1536,433,98,150,78,0,102,152]
  for(const lid of [.38,1])blink.stamp(ctx,{},entry,lid,0,0,150,78)
  assert.deepEqual(ticks.filter(([name])=>name==='drawImage').map(t=>t[2]),[0,152])
})
