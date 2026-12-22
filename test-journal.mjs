import { buildSync } from 'esbuild'
import { strict as assert } from 'node:assert'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { createContext, runInContext } from 'node:vm'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('.', import.meta.url))
const runtime = buildSync({ absWorkingDir:root, entryPoints:['engine/runtime.ts'], bundle:true, write:false })
const env = createContext({})
env.window = env
runInContext(runtime.outputFiles[0].text, env)
for (const file of ['icons','campaign','summon','tryst','archive','dispatch','afterhours','journal'])
  runInContext(readFileSync(root + file + '.js','utf8'),env)
const { StarRuntime:{journal:B}, Archive:A, Pool } = env
const clone = x => JSON.parse(JSON.stringify(x))
const fresh = () => clone(A.read(JSON.stringify({ v:2, pool:Pool.initial() })).state)
const restore = s => clone(A.read(A.pack(s)).state)
function perfect(){
  const s = fresh()
  for(const [i, id] of [1,2,3].entries()){
    s.battles[id] = true
    s.endings[[11,34,39][i]] = {id}
    s.letters[id+'-night-1'] = true
    ;(s.afterhours ??= {})[id] = {album:{2:{id}}}
  }
  s.pool.owned = [1,2,3,4,5,6,7,8]
  s.pool.draws = 10
  s.trained[2] = 1
  s.puzzles = Array.from({length:18},(_,i)=>i+1)
  s.campaign = {cleared:30}
  return s
}
test('初始档和旧档只读访问，无体验召唤、预览、未读信或队伍编成奖励',()=>{
  const st = fresh(), before=JSON.stringify(st)
  for (const n of [-1,0,...Array.from({length:66},(_,i)=>i+1),'1',NaN,1.1]){
    assert.equal(B.claim(st, n),false)
    assert.equal(B.wear(st, n),false)
    assert.equal(B.reply(st, n,0),false)
  }
  const summary = B.overview(st)
  assert.equal(summary.goals.length,15)
  assert.equal(summary.pending + summary.ready + summary.pin,0)
  assert.equal(JSON.stringify(st),before)
  st.letters['2-gala-1']=true
  st.endings[12]={id:2}
  st.afterhours={2:{run:{chapter:2},album:{8:{}}}}
  st.puzzles=[1,1]
  const res=B.overview(st)
  assert.equal(res.girls[1].stamps,0)
  assert.equal(res.goals[13].value,1)
})
test('首领首通前不能回信，首通后只能二选一，奖励不能冒用回信编号',()=>{
  const st = fresh()
  for (let i=1;i<=6;i++){
    const n = i*5
    st.campaign={cleared:n-1}
    assert.equal(B.reply(st,n,0),false)
    st.campaign.cleared++
    assert.equal(B.overview(st).pending,1)
    for(const c of [-1,'0',0.2,true,2,null])assert.equal(B.reply(st,n,c),false)
    assert.equal(B.reply(st,n,i%2),true)
    assert.equal(B.reply(st,n,1-i%2),false)
    assert.equal(B.reply(st,n,i%2),false)
    assert.equal(B.claim(st,41+2*(i-1)),false)
    assert.equal(B.overview(st).posts[i-1].answer,i%2)
    assert.equal(B.overview(st).pending,0)
  }
  assert.equal(B.claim(st,13),true)
})
test('十五件行程逐项发放一次，持久化后不可双领，兼容曾用过的日志编号',()=>{
  const st = perfect(), initial=st.pool.tickets
  st.logbook=[64]
  for (const n of [30,25,5,10,15,20])assert.equal(B.reply(st,n,0),true)
  assert.equal(B.overview(st).ready,15)
  for(const g of B.overview(st).goals){
    assert.equal(B.claim(st,g.id),true)
    assert.equal(B.claim(st,g.id),false)
    assert.equal(B.claim(clone(st),g.id),false)
  }
  assert.equal(st.pool.tickets, initial+15)
  assert.equal(B.overview(st).ready,0)
  assert.deepEqual(st.logbook.slice(0,7),[64,51,49,41,43,45,47])
  const old = fresh()
  old.trained[3] = 1
  assert.equal(B.claim(old,1),true)
  assert.equal(B.claim(restore(old),1),false)
})
test('每位 SSR 独立集齐印记，胸针互斥，可摘下，切换不改变回信先后',()=>{
  const st = perfect()
  st.logbook=[1,51,41,43,46]
  for(const id of [1,2,3]){
    const missing = clone(st)
    delete missing.letters[id+'-night-1']
    assert.equal(B.wear(missing,id),false)
    assert.equal(B.overview(missing).girls[id-1].stamps,2)
    assert.equal(B.wear(st,id),true)
    assert.equal(B.overview(st).pin,id)
    assert.deepEqual(clone(st.logbook),[1,51,41,43,46,30+id])
  }
  assert.equal(B.wear(st,0),true)
  assert.equal(B.overview(st).pin,0)
  assert.deepEqual(clone(st.logbook),[1,51,41,43,46])
  assert.throws(()=>restore({...fresh(),logbook:[31,33]}))
})
test('手账可从新旧存档进入，六封来信可阅读、回复和重看，不触碰已有战斗',()=>{
  for(const st of [fresh(),perfect()]){
    let callback, saves=0
    const root={classList:{add(){}},scrollTop:0,addEventListener(_,f){callback=f},removeEventListener(){callback=null},
      querySelector(){return null},contains:()=>true}
    const click=(op,n)=>callback({target:{closest:()=>({dataset:{jr:op,value:n},matches:()=>false})}})
    const ignore=()=>{}
    const view=env.Logbook.mount(root,{st,by:id=>({name:'角色'+id,chapter:'章'}),asset:k=>k,level:()=>1,save:()=>++saves,
      sfx:ignore,toast:ignore,act:{},music:ignore,attire:()=> 'field'})
    const campaign=JSON.stringify(st.campaign)
    click('page',0)
    for(let i=0;i<3;i++)click('leaf',i)
    click('page',1)
    for(let i=1;i<=3;i++)click('girl',i)
    click('page',2)
    for(let i=5;i<=30;i+=5){
      click('open',i)
      if(st.campaign){
        assert.match(root.innerHTML,/选一封回信/)
        click('reply',i%2)
        click('reply',1-i%2)
        assert.match(root.innerHTML,/我的回信/)
      } else assert.doesNotMatch(root.innerHTML,/选一封回信/)
      assert.equal(view.back(),true)
    }
    assert.equal(saves,st.campaign?6:0)
    assert.equal(JSON.stringify(st.campaign),campaign)
    view.dispose()
    assert.equal(callback,null)
  }
})

test('手账键盘快捷键支持切目录、切子页、一键全领契约信及回信与退回信箱',()=>{
  const st = perfect(), initial = st.pool.tickets, readyCount = B.overview(st).ready
  let keyHandler = null, clickHandler = null, saves = 0
  env.document = {
    querySelector: () => null,
    addEventListener(type, fn) { if (type === 'keydown') keyHandler = fn },
    removeEventListener(type, fn) { if (type === 'keydown' && keyHandler === fn) keyHandler = null },
  }
  try {
    const root = {
      classList: { add() {} },
      scrollTop: 0,
      addEventListener(_, f) { clickHandler = f },
      removeEventListener() { clickHandler = null },
      querySelector() { return null },
      contains: () => true,
    }
    const key = (k) => keyHandler({ key: k, preventDefault() {} })
    const click = (op, n) => clickHandler({ target: { closest: () => ({ dataset: { jr: op, value: n }, matches: () => false }) } })
    const view = env.Logbook.mount(root, {
      st, by: id => ({ name: '角色' + id, chapter: '章' }), asset: k => k, level: () => 1,
      save: () => ++saves, sfx() {}, toast() {}, act: {}, music() {}, attire: () => 'field',
    })
    assert.equal(view.place().page, 0)
    key('ArrowRight')
    assert.equal(view.place().leaf, 1)
    key('a')
    assert.equal(st.pool.tickets, initial + readyCount)
    key('2')
    assert.equal(view.place().page, 1)
    key('ArrowRight')
    assert.equal(view.place().hero, 2)
    key('3')
    assert.equal(view.place().page, 2)
    click('open', 5)
    assert.equal(view.place().current, 5)
    key('2')
    assert.equal(B.overview(st).posts[0].answer, 1)
    key('Backspace')
    assert.equal(view.place().current, 0)
    view.dispose()
    assert.equal(keyHandler, null)
  } finally {
    delete env.document
  }
})


