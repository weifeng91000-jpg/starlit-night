import assert from 'node:assert/strict'
import { test } from 'node:test'
globalThis.window={}
await import('./runtime.js')
const {folio:{collection:album},progression}=window.StarRuntime
delete globalThis.window

function card(id,owned=true,trained=false,copies=0,level=1){
  return Object.freeze({
    id, owned,trained,copies,level,photo:'p'+id,steel:'s'+id,name:'测试者'+id,full:'角色·测试者'+id,
    color:'#dcc',rank:id===4?'UR':id>4?'SR':'SSR'
  })
}
test('A duplicate, trial or level promotion lights the same album in an existing save',()=>{
  const titles=new Set()
  const seen=[0,0,0]
  for(let id=1;id<=8;id++)for(const owned of [false,true])for(const trained of [false,true]){
    for(const copies of [0,1,2,3,50])for(const earned of [0,9,10,55,100,900]){
      const progress={xp:{[id]:earned},pool:{copies:{[id]:copies}}}
      const level=progression.rank(progression.xp(progress,id))
      const p=card(id,owned,trained,copies,level)
      const n=album.tier(p)
      const markup=album.render(p,name=>'/assets/'+name,0)
      assert.equal(n,owned?Math.max(copies>=3?2:copies>0?1:0,trained?Math.min(level,2):0):0)
      assert.equal(markup.includes('tc-letter'),n>0)
      assert.equal(markup.includes('tc-sign'),n===2)
      assert.ok(markup.includes('edge-'+p.rank.toLowerCase()+'.webp'))
      assert.ok(!markup.includes('undefined')&&!markup.includes('NaN'))
      if(n)titles.add(markup.match(/tc-letter">[^]+?<strong>([^<]+)<\/strong>/)[1])
      seen[n]++
    }
  }
  assert.equal(titles.size,8)
  assert.ok(seen.every(Boolean))
})

test('All 16 replies, a second reply and original art are read-only and disposable',()=>{
  const letters=new Set()
  for(let id=1;id<=8;id++){
    const p=card(id,true,true,0,2),nodes=new Map(),bindings=new Map()
    const keyed=sel=>{
      if(!nodes.has(sel))nodes.set(sel,{
        style:{},innerHTML:'',setAttribute(k,v){this[k]=v},
        addEventListener(k,v){bindings.set(k,v)},
        removeEventListener(k,v){assert.equal(v,bindings.get(k));bindings.delete(k)}
      })
      return nodes.get(sel)
    }
    const classes=new Set()
    const root={...keyed('root'),contains:()=>true,querySelector:keyed,
      classList:{toggle(k,v){if(v)classes.add(k);else classes.delete(k)}}}
    const sounds=[]
    const controller=album.mount(root,p,x=>sounds.push(x))
    const fire=cmd=>bindings.get('click')({target:{closest:()=>({dataset:{tc:cmd},isConnected:true})}})
    const body=()=>keyed('.tc-script').innerHTML
    fire('answer-1')
    assert.equal(body(),'')
    fire('flip')
    assert.ok(classes.has('tc-turned'))
    for(const reply of [0,1]){
      assert.ok(body().includes('answer-'+reply))
      fire('answer-'+reply)
      assert.ok(body().includes('换一句回她'))
      letters.add(body().match(/<blockquote>(.*?)<\/blockquote>/)[1])
      fire('retry')
    }
    fire('plain')
    assert.equal(body(),'')
    assert.ok(!classes.has('tc-turned')&&classes.has('tc-plain'))
    assert.equal(sounds.filter(v=>v==='magic').length,2)
    controller.dispose()
    assert.equal(bindings.size,0)
  }
  assert.equal(letters.size,16)
})

test('Collection card supports keyboard flip (F), reply (1/2), retry (R), and plain view (V)',()=>{
  let keyFn=null
  globalThis.document={
    addEventListener(type,fn){if(type==='keydown')keyFn=fn},
    removeEventListener(type,fn){if(type==='keydown'&&keyFn===fn)keyFn=null},
  }
  try{
    const p=card(1,true,true,0,2),nodes=new Map(),bindings=new Map(),classes=new Set()
    const keyed=sel=>{
      if(!nodes.has(sel))nodes.set(sel,{
        style:{},innerHTML:'',setAttribute(k,v){this[k]=v},focus(){},
        querySelector(){return {focus(){}}},
        addEventListener(k,v){bindings.set(k,v)},
        removeEventListener(k,v){bindings.delete(k)}
      })
      return nodes.get(sel)
    }
    const root={...keyed('root'),contains:()=>true,querySelector:keyed,
      classList:{toggle(k,v){if(v)classes.add(k);else classes.delete(k)}}}
    const ctrl=album.mount(root,p,()=>{})
    const key=k=>keyFn({key:k,preventDefault(){},target:{matches:()=>false}})
    key('f')
    assert.ok(classes.has('tc-turned'))
    key('1')
    assert.ok(keyed('.tc-script').innerHTML.includes('换一句回她'))
    key('r')
    assert.ok(keyed('.tc-script').innerHTML.includes('answer-0'))
    key('v')
    assert.ok(!classes.has('tc-turned')&&classes.has('tc-plain'))
    ctrl.dispose()
    assert.equal(keyFn,null)
  }finally{
    delete globalThis.document
  }
})


