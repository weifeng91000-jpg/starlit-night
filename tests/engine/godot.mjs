// The Web adapter is exercised with a synchronous mock of JavaScriptBridge.
// The actual GDScript and the rule/AI parity corpus run via npm run test:godot.
import {runInNewContext} from 'node:vm'
import {readFileSync} from 'node:fs'
import {test} from 'node:test'
import assert from 'node:assert/strict'
import {bundle,root,Element,game} from './support.mjs'
const compiled=bundle('engine/arena.ts')
const signal=()=>new Promise(resolve=>setImmediate(resolve))
const noop=()=>{}
const path=name=>'assets/'+name
const field=()=>({container:root(),enemy:root(),party:root(),intent:root()})
const card=(hero=1)=>({name:'测试牌',hero,id:'h'+hero+'1',kind:'技能',element:'月'})
const board=(id=1)=>({stage:{id},phase:'play',team:[1,2],hand:[card()],enemy:{charge:0,shield:0},player:{energy:2},canSwap:true})
function host(){
 const frame=[]
 const win={devicePixelRatio:2}, body=root(), packets=[],load=[],cache=new Set(),pending=new Map()
 const document={title:'测试',body,createElement(){return Object.assign(new Element('canvas'),{dataset:{}})}}
 const fake=class {init(){return Promise.resolve()}preloadFile(){return Promise.resolve()}start(){return Promise.resolve()}}
 const fetch=url=>new Promise(resolve=>{load.push(url);pending.set(url,()=>resolve({ok:true,arrayBuffer:()=>new Uint8Array([1])}))})
 runInNewContext(compiled,{window:win,document,requestAnimationFrame:fn=>frame.push(fn),Engine:fake,Image:class{decode(){return new Promise(()=>{})}},queueMicrotask,console,fetch})
 const h=win.StarBattle, port=win.StarportBridge
 function connect(){
  port.connectStage(str=>{
   const packet=JSON.parse(str)
   packets.push(packet)
   if(packet.op==='texture'){
    assert.ok(port.take(packet.key))
    cache.add(packet.key)
    port.cache(packet.key,true)
   }
   if(packet.op==='order')port.decision(packet.seq,packet.frame.count===1)
   if(packet.op==='settle')port.outcome(packet.seq,JSON.stringify({winner:'player'}))
  },'4.6.2-stable (official)')
 }
 const last=op=>packets.findLast(p=>p.op===op)
 const present=()=>port.presented(last('show').scene)
 return {h,port,connect,present,packets,load,pending,cache,last,body,frame,document}
}

test('Godot 载入前可使用规则模块，载入后请求同步命令校验和结算',()=>{
 const world=host(), {h}=world
 assert.equal(h.order(board(),{type:'play',index:0}),undefined)
 world.connect()
 assert.equal(h.order(board(),{type:'play',index:0}),true)
 assert.equal(h.order(board(),{type:'play',index:null}),false)
 assert.equal(h.order({...board(),hand:[]},{type:'pass'}),false)
 assert.equal(h.settle({}).winner,'player')
 assert.match(h.version,/Godot 4.6.2/)
})
test('引擎晚于选牌完成，只挂接最新场面',()=>{
 const w=host(), a=w.h.create(path), f=field()
 a.show(board(1),field());a.show(board(2),f);a.select(card(2))
 w.connect();w.present()
 assert.equal(w.last('show').front,'foe2')
 assert.equal(w.last('focus').card.hero,2)
 assert.equal(f.container.children.length,1)
 a.dispose()
 assert.equal(f.container.children.length,0)
 assert.equal(w.body.children.length,1)
})
test('30 个图集来自本地图集，图鉴可切换动作',()=>{
 const w=host();w.connect()
 for(let i=1;i<=30;i++){
  let ready=0
  const key='foe'+i,url=path(key+'.webp')
  const image=readFileSync(game+url)
  assert.equal(image.toString('ascii',8,12),'WEBP')
  const p=w.h.model(root(),url,()=>ready++,i)
  w.present()
  assert.equal(ready,1)
  assert.equal(w.last('show').front,key)
  for(const name of ['attack','hurt','idle']){p.play(name);assert.equal(w.last('pose').name,name)}
  p.dispose()
 }
})
test('迟到的图集和选牌请求不得覆盖当前战场',async()=>{
 const w=host();w.connect()
 const a=w.h.create(path)
 a.show(board(1),field());a.show(board(2),field())
 a.select(card(1));a.select(card(2))
 for(const [,done] of w.pending)done()
 await signal()
 assert.equal(w.cache.has('foe1'),false)
 assert.equal(w.cache.has('foe2'),true)
 assert.equal(w.cache.has('sigil-h11'),false)
 assert.equal(w.cache.has('sigil-h21'),true)
 a.dispose()
})
test('复用图鉴前后的 Godot 画布和手牌',()=>{
 const w=host();w.connect()
 const f=field(), area=root(), a=w.h.create(path)
 a.show(board(12),f);a.select(card(3));w.present()
 const canvas=f.container.children[0]
 const viewer=w.h.model(area,'blob:atlas',noop,19);w.present()
 assert.equal(area.children[0],canvas)
 assert.equal(f.container.children.length,0)
 viewer.dispose();w.present()
 assert.equal(f.container.children[0],canvas)
 assert.equal(w.last('show').front,'foe12')
 assert.equal(w.last('focus').card.hero,3)
 a.dispose()
})
test('图鉴加载时退出原战场，关闭图鉴不再还原旧战局',()=>{
 const w=host();w.connect()
 const a=w.h.create(path),f=field()
 a.show(board(1),f)
 const v=w.h.model(root(),'blob:steam',noop,2)
 a.dispose();v.dispose()
 assert.equal(w.last('show').front,'foe2')
 assert.equal(f.container.children.length,0)
})
test('八种角色兵装和战术牌分别请求武器与技能纹章',()=>{
 const w=host();w.connect()
 const a=w.h.create(path)
 a.show(board(),field())
 for(let i=1;i<=8;i++){
  a.select(card(i))
  assert.ok(w.load.includes(path((i===1?'arch':'arm'+i)+'.webp')))
  assert.ok(w.load.includes(path('sigil-h'+i+'1.webp')))
 }
 a.select({...card(0),kind:'战术',id:'tide2'})
 assert.equal(w.last('focus').card.symbol,'spell-tide2')
 a.dispose()
})
test('争牌镜像对手按当前亮牌交换前后位，隐藏信息不传给场景',()=>{
 const w=host();w.connect()
 const a=w.h.create(path), b=board(31)
 // No image decoder is needed to check the public packets.
 Object.assign(b,{stage:{id:31,tier:'draft',team:[5,2]},intent:card(2),pile:['secret'],seed:42})
 a.show(b,field())
 const packet=w.last('show')
 assert.equal(packet.front,'medalAlly2');assert.equal(packet.back,'medalLead5')
 assert.ok(!('seed'in packet)&&!('pile'in packet))
 assert.ok(!w.load.includes('assets/foe31.webp'))
 a.dispose()
})
for(const mode of ['complete','cancel','skip','reattach','dispose'])test('命中与收尾各至多一次 · '+mode,async()=>{
 const w=host();w.connect()
 const a=w.h.create(path),calls=[]
 const timing={strike:()=>calls.push('hit'),end:()=>calls.push('end')}
 const event={player:card(),preview:{player:{spent:true}}}
 a.show(board(1),field())
 assert.equal(a.clash(event,false,timing),null)
 w.present()
 const stop=a.clash(event,true,timing)
 assert.ok(stop)
 assert.equal(a.clash(event,false,timing),null)
 const {scene,serial}=w.last('clash')
 const send=s=>w.port.beat(scene,serial,s)
 if(mode==='cancel')stop()
 if(mode==='reattach')a.show(board(2),field())
 if(mode==='dispose')a.dispose()
 if(mode!=='skip'){send('strike');send('strike')}
 send('end');send('strike');send('end')
 await signal()
 assert.deepEqual(calls,['complete','skip'].includes(mode)?['hit','end']:[])
 a.dispose()
})

test('首帧后恢复网页版本标题，避免与旧版标签混淆',()=>{
 const world=host()
 world.connect()
 world.document.title='原生项目'
 world.frame.forEach(fn=>fn(0))
 assert.equal(world.document.title,'测试')
})
