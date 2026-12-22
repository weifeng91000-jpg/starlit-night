// Headless loader contract. The classic script's load event can still fire after
// an exception or a cached empty JS file, so emulate registration separately.
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { setImmediate as flush } from 'node:timers/promises'
import assert from 'node:assert/strict'
const js = readFileSync(new URL('./studio.js',import.meta.url),'utf8')
const parent = {isConnected:true}
const check = (msg,actual,expected) => {
  const ok = actual===expected
  console.log(ok?'PASS':'FAIL',msg,'actual',actual,'expected',expected)
  if(!ok) process.exitCode=1
}
function setup(){
  const head = new Set(), log = [], errors = []
  let opened = 0, closed = 0
  const window = {}
  const append = script => {
    assert.equal(script.src,'character.js')
    head.add(script)
    log.push(script)
  }
  const document = {
    head: { append, appendChild:append },
    createElement(tag){
      assert.equal(tag,'script')
      return {remove(){head.delete(this)}}
    },
  }
  runInNewContext(js,{window,document,console:{warn:(...x)=>errors.push(x)}},{filename:'studio.js'})
  const register = () => {
    window.StarRoom = {mount(){},armory(){opened++;return {dispose(){closed++}}}}
  }
  return {head,log,window,register,errors,open:()=>window.Studio.armory(parent,1),counts:()=>[opened,closed].join('/')}
}
{
  const s = setup(), early=s.open(), late =s.open()
  early.dispose()
  await flush()
  assert.equal(s.log.length,1)
  s.register()
  s.log[0].onload()
  await flush()
  late.dispose()
  check('shared request and disposed host',s.counts(),'1/1')
}
{
  const s=setup()
  for(let i=0;i<6;i++){
    const a=s.open()
    await flush()
    s.log.at(-1).onerror()
    await flush()
    a.dispose()
  }
  check('network errors remain retryable',s.log.length,6)
  check('failed script tags retained after 6 visits',s.head.size,0)
}
{
  const s=setup()
  const a=s.open()
  await flush()
  s.log[0].onload() // empty body, no StarRoom installed
  await flush()
  a.dispose()
  for(let i=0;i<3;i++){
    const n=s.log.length, b=s.open()
    await flush()
    if(s.log.length>n){
      s.register() // repaired file is available
      s.log.at(-1).onload()
      await flush()
    }
    b.dispose()
  }
  check('requests after empty JS then 3 visits',s.log.length,2)
  check('recovered viewers opened/disposed',s.counts(),'3/3')
}
{
  const s=setup()
  s.window.loadRoomBundle=()=>{throw Error('fixture: inline import failed')}
  let threw=false, first
  try{first=s.open()}catch{threw=true}
  await flush()
  first?.dispose()
  s.window.loadRoomBundle=s.register
  const next=s.open()
  await flush()
  next.dispose()
  check('inline failure throws through collection UI',threw,false)
  check('inline retry after transient error',s.counts(),'1/1')
}
