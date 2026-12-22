// node test-ritual.mjs · 使用真实主控、召唤、动画、战役与存档，全部资源和时间均留在内存。
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createContext,runInContext} from 'node:vm'

const source=Object.fromEntries(['archive','campaign','tryst','story','battle','ritual','summon','runtime','main'].map(name=>
  [name, readFileSync(new URL(name+'.js',import.meta.url),'utf8')]))
const copy=x=>JSON.parse(JSON.stringify(x))
const ranks=['UR','SSR','SR']
const key='starnight.scarlet.3d.v1'
const numbers=el=>(el.textContent.match(/\d+(?:\.\d+)?/g)||[]).map(Number)
const q=(el,sel)=>{const found=el.querySelector(sel);assert.ok(found,'找不到 '+sel);return found}

// 同一时钟推进动画和兜底定时器，允许单独挂起动画帧来模拟后台页。
function virtualTime(){
  let now=0,id=0
  const queue=new Map()
  const add=(cb,ms,frame=false)=>{
    queue.set(++id,{cb,at:now+ms,frame})
    return id
  }
  const cancel=id=>queue.delete(id)
  return {
    api:{setTimeout:add,clearTimeout:cancel,requestAnimationFrame:cb=>add(cb,40,true),cancelAnimationFrame:cancel,performance:{now:()=>now}},
    get pending(){return queue.size},
    tick(ms,frames=true){
      const end=now+ms
      for(let i=0;i<512;i++){
        const pending=[...queue.entries()].filter(([,v])=>v.at<=end&&(frames||!v.frame)).sort((a,b)=>a[1].at-b[1].at)
        if(!pending.length){now=end;return}
        const [n,job]=pending[0]
        queue.delete(n)
        now=Math.max(now,job.at)
        job.cb(now)
      }
      assert.fail('计时器没有结束')
    }
  }
}
function drawing(){
  const stats={frames:0,gradients:0,depth:0,transforms:0,letters:[]}
  const check=(...args)=>{assert.ok(args.every(Number.isFinite))}
  const ctx={
    save(){stats.depth++},
    restore(){assert.ok(--stats.depth>=0)},
    set globalAlpha(n){assert.ok(n>=0&&n<=1)},
    setTransform(...v){check(...v);stats.transforms++},
    drawImage(image,x,y,w,h,dx,dy,dw,dh){
      check(x,y,w,h,dx,dy,dw,dh)
      assert.ok(w===h && dw===dh && dw>0)
      assert.ok(x>=0 && x+w<=image.naturalWidth && y>=0 && y+h<=image.naturalHeight)
      stats.letters.push(w===448 ? x/w+y/h*8 : -1)
    },
    clearRect(...v){check(...v);stats.frames++},
    createRadialGradient(...v){
      check(...v)
      assert.ok(v[2]>=0&&v[5]>=0)
      stats.gradients++
      return {addColorStop(n,c){assert.ok(n>=0&&n<=1&&/^#[0-9a-f]{6,8}$/i.test(c))}}
    },
  }
  for(const name of ['beginPath','moveTo','lineTo','quadraticCurveTo','fill','fillRect','stroke','arc','rotate','translate'])ctx[name]=check
  return {ctx,stats}
}

// 只解析本游戏生成的元素、文本和属性。点击真实存在的按钮并冒泡到原委托监听器。
// 替换内容时旧节点会脱离父层，弹窗和禁用控件遵循各自的输入边界。
function dom(buffer){
  class Element {
    constructor(tag){
      this.tag=tag
      this.children=[]
      this.attrs={}
      this.dataset={}
      this.events=new Map()
      this.open=false
      this.style={setProperty(k,v){this[k]=v},removeProperty(k){delete this[k]}}
      this.className=''
      const classes=()=>this.className.split(/\s+/).filter(Boolean)
      this.classList={
        contains:k=>classes().includes(k),
        toggle:(k,on=!classes().includes(k))=>{
          this.className=[...classes().filter(x=>x!==k),...(on?[k]:[])].join(' ')
          return on
        },
        add:k=>this.classList.toggle(k,true),
        remove:k=>this.classList.toggle(k,false),
      }
      if(tag==='canvas'){
        this.clientWidth=1200
        this.clientHeight=680
        this.getContext=type=>{assert.equal(type,'2d');return buffer}
      }
    }
    setAttribute(k,v){
      this.attrs[k]=String(v)
      if(k.startsWith('data-'))this.dataset[k.slice(5)]=String(v)
      if(k==='class')this.className=String(v)
      if(k==='value')this.value=String(v)
      if(k==='disabled')this.disabled=true
    }
    getAttribute(k){return this.attrs[k]??null}
    removeAttribute(k){
      delete this.attrs[k]
      if(k.startsWith('data-'))delete this.dataset[k.slice(5)]
    }
    get valueAsNumber(){return this.value===''?NaN:Number(this.value)}
    get textContent(){return this.children.map(item=>item.textContent??item).join('')}
    set textContent(t){this.replaceChildren(String(t))}
    set innerHTML(html){
      assert.doesNotMatch(html,/\b(?:undefined|NaN|Infinity)\b/)
      this.replaceChildren()
      const list=[this]
      for(const [token] of html.matchAll(/<[^>]+>|[^<]+/g)){
        if(token.startsWith('</')){
          assert.equal(list.pop().tag,token.slice(2,-1))
        }else if(token[0]==='<'){
          const [,tag,attr]=/^<([\w-]+)(.*)>$/s.exec(token)
          const node=new Element(tag)
          for(const [,k,v] of attr.matchAll(/([\w:-]+)(?:="([^"]*)")?/g))node.setAttribute(k,v??'')
          list.at(-1).appendChild(node)
          if(!token.endsWith('/>')&&!['img','input','br','hr'].includes(tag))list.push(node)
        }else list.at(-1).children.push(token)
      }
      assert.equal(list.length,1)
    }
    matches(sel){
      if(sel.includes(','))return sel.split(',').some(x=>this.matches(x))
      if(sel[0]==='.')return this.classList.contains(sel.slice(1))
      if(sel[0]==='#')return this.attrs.id===sel.slice(1)
      if(sel[0]==='['){
        const [,k,v]=/^\[([\w-]+)(?:="([^"]+)")?\]$/.exec(sel)
        return v===undefined?Object.hasOwn(this.attrs,k):this.attrs[k]===v
      }
      return this.tag===sel
    }
    querySelectorAll(sel){
      const found=[]
      for(const item of this.children)if(item instanceof Element){
        if(item.matches(sel))found.push(item)
        found.push(...item.querySelectorAll(sel))
      }
      return found
    }
    querySelector(sel){return this.querySelectorAll(sel)[0]??null}
    closest(sel){return this.matches(sel)?this:this.parent?.closest(sel)??null}
    contains(node){return node===this||!!node?.parent&&this.contains(node.parent)}
    appendChild(node){
      if(node instanceof Element){node.remove();node.parent=this}
      this.children.push(node)
    }
    append(node){this.appendChild(node)}
    replaceChildren(...nodes){
      for(const node of this.children)if(node instanceof Element)node.parent=null
      this.children=[]
      for(const node of nodes)this.appendChild(node)
    }
    remove(){if(this.parent){this.parent.children=this.parent.children.filter(x=>x!==this);this.parent=null}}
    addEventListener(type,fn,options){if(!this.events.has(type))this.events.set(type,new Map());this.events.get(type).set(fn,options)}
    removeEventListener(type,fn){this.events.get(type)?.delete(fn)}
    dispatch(type,props={}){
      let stop=false
      const event={target:this,preventDefault(){this.defaultPrevented=true},stopPropagation(){stop=true},...props}
      const chain=[]
      for(let el=this;el;el=el.parent)chain.push(el)
      for(const capture of [true,false]){
        for(const node of capture?[...chain].reverse():chain){
          if(stop) break
          for(const [fn,opt] of [...node.events.get(type)??[]]){
            if((opt===true||!!opt?.capture)!==capture)continue
            if(opt?.once)node.removeEventListener(type,fn)
            fn(event)
          }
        }
      }
      return event
    }
    click(){if(!this.disabled)this.dispatch('click')}
    focus(){document.activeElement=this}
    animate(){}
    showModal(){this.open=true}
    close(){this.open=false}
  }
  const document=new Element('document')
  document.createElement=tag=>new Element(tag)
  document.body=new Element('body')
  document.appendChild(document.body)
  document.body.innerHTML='<div id="sky"></div><div id="dust"></div><main id="app"></main><div id="bar"></div><dialog id="panel"></dialog><div id="toast"></div>'
  return document
}

function game({saved,random=[0.1],reduced=false,noCanvas=false,noRitual=false,onReward,onSave}={}){
  const clock=virtualTime(),paint=drawing()
  const document=dom(noCanvas?null:paint.ctx)
  const calls=[],sounds=[],preloads=[],routes=[],writes=[]
  let cursor=0, st, context
  const env=createContext({
    document,...clock.api,
    Math:Object.assign(Object.create(Math),{random:()=>random[cursor++%random.length]}),
    devicePixelRatio:3,
    matchMedia:()=>({matches:reduced}),
    Image:class {set src(src){preloads.push(src)}},
    localStorage:{
      getItem:k=>k===key?saved??null:null,
      setItem(k,v){assert.equal(k,key);writes.push(v);saved=v}
    },
    icon:()=>'',scenery:()=>'',
    Score:{create:()=>({play:k=>sounds.push(k),set(){},scene(){},pause(){}})},
    Lobby:{header:()=>'',mount:(_,ctx)=>{st=ctx.st}},
    Frontier:{mount:(_,ctx)=>{routes.push(['frontier',ctx.candidate])}},
    Afterhours:{mount:(_,ctx)=>{routes.push(['night',ctx.id])}}
  })
  env.window=env
  for(const [name,text] of Object.entries(source)){
    if(name==='ritual'&&noRitual)continue
    runInContext(text,env,{filename:name+'.js'})
  }
  const mount=env.Pool.mount
  env.Pool.mount=(el,ctx)=>{
    context=ctx
    return mount(el,{...ctx,
      afterDraw(result){
        calls.push(copy(result))
        ctx.afterDraw(result)
        onReward?.(ui)
      },
      save(){const ok=ctx.save();onSave?.(ui);return ok}
    })
  }
  const ui={
    env,document,clock,paint:paint.stats,preloads,calls,sounds,writes,routes,
    get state(){return st},
    get pool(){return st.pool},
    get saved(){return saved},
    get rngCalls(){return cursor},
    peek(n){return random[(cursor+n)%random.length]},
    get ctx(){return context},
    get live(){return q(document,'.hs-pool')},
    get view(){return q(this.live,'.hs-view')},
    get dialog(){return q(this.live,'.hs-overlay')},
    open(){env.G.summon();return this},
    find(action){return (this.dialog.open?this.dialog:this.view).querySelector('[data-hs="'+action+'"]')},
    click(action){
      const b=this.find(action)
      assert.ok(b&&!b.disabled,'按钮不可用 '+action)
      b.click()
    },
    key(key,extra={}){return document.body.dispatch('keydown',{key,...extra})},
    leave(){
      env.G.home()
      assert.ok(!document.querySelector('.hs-pool'))
      assert.equal(paint.stats.depth,0)
      clock.tick(5000)
      assert.equal(clock.pending,0)
    }
  }
  return ui
}

// 以相同随机流直接调用真实 Pool.draw，和主控按钮从扣信到存盘的全部状态逐项比较。
let awards=0
function buy(ui,n=1){
  const {calls,env,writes}=ui
  const before=calls.length,saves=writes.length,used=ui.rngCalls
  const expected=copy(ui.pool)
  let k=0
  const pulls=copy(env.Pool.draw(expected,n,()=>ui.peek(k++)))
  assert.equal(pulls.length,n)
  ui.click(n===1?'one':'ten')
  assert.equal(calls.length,before+1)
  assert.deepEqual(calls.at(-1),pulls)
  assert.equal(ui.rngCalls,used+k)
  assert.deepEqual(copy(ui.pool),copy(expected))
  assert.ok(writes.length>saves)
  for(const raw of writes.slice(saves))assert.deepEqual(copy(env.Archive.read(raw).state.pool),copy(expected))
  awards++
  return pulls
}
const person=(ui,id)=>ui.ctx.people.find(p=>p.id===id)
function profile(ui,draw){
  const card=q(ui.view,'.hs-profile')
  const p=person(ui,draw.id)
  assert.equal(ui.live.dataset.rarity,draw.rank)
  assert.equal(q(card,'h2').textContent,p.full)
  assert.equal(q(card,'.hs-rank').textContent,draw.rank)
  assert.equal(q(q(card,'.hs-spell'),'b').textContent,ui.env.Campaign.heroes[p.id].cards[4].name)
  const support = ui.ctx.mission && p.id !== ui.ctx.lead
  const spell=q(card,'.hs-spell')
  assert.equal(q(spell,'span').textContent,(support?'邀约支援':'远征绝技')+' · '+p.weapon)
  if(support)assert.equal(q(spell,'p').textContent,ui.env.supportTips[p.id])
  else assert.match(q(spell,'p').textContent,/攻 \d+/)
  assert.equal(!!q(card,'.hs-sigil').querySelector('b'),!!draw.pity)
  if(draw.pity)assert.ok(q(card,'.hs-sigil').textContent.includes(draw.pity))
  if(ui.env.Ritual)assert.ok(q(card,'.hr-crest').querySelector('path').getAttribute('d').length>20)
}
function checkGrid(ui,pulls,i){
  const buttons=q(ui.view,'.hs-grid').querySelectorAll('button')
  assert.equal(buttons.length,10)
  for(const [index,b] of buttons.entries()){
    assert.equal(b.getAttribute('aria-pressed'),String(index===i))
    assert.equal(q(b,'img').getAttribute('alt'),person(ui,pulls[index].id).full)
    assert.equal(q(b,'.hs-rank').textContent,pulls[index].rank)
  }
  profile(ui,pulls[i])
}
function checkXP(ui,before,after){
  const grow=q(ui.view,'.hs-grow')
  const level=x=>1+Math.floor(x/100)
  assert.deepEqual(numbers(q(grow,'b')),[...new Set([level(before),level(after)])])
  assert.deepEqual(numbers(q(grow,'small')),[after%100,100])
  const style=q(q(grow,'.hs-xp'),'i').getAttribute('style')
  for(const [k,value] of [['xp',after%100],['start',level(before)===level(after)?before%100:0]]){
    assert.equal(+style.match(new RegExp('--'+k+':\\s*(\\d+)%'))[1],value)
  }
}
function history(ui,pool=ui.pool){
  ui.click('history')
  const rows=q(ui.dialog,'.hs-hist').querySelectorAll('div')
  assert.equal(rows.length,pool.history.length)
  rows.forEach((row,i)=>{
    const r=pool.history[i]
    assert.deepEqual(numbers(q(row,'small')),[r.no])
    assert.equal(q(row,'.hs-rank').textContent,r.rank)
    assert.equal(q(row,'span').textContent,person(ui,r.id).full)
  })
  ui.click('close')
}

// 首抽的独立参照，以主控角色稀有度为准。所有有权重的稀有度已满时，其余伙伴等概率。
function distribution(pool,people){
  const first=!pool.draws&&pool.owned.length<people.length
  const groups=ranks.map(k=>people.filter(p=>p.rank===k&&(!first||!pool.owned.includes(p.id))).map(p=>p.id))
  const rate=pool.noUR===19?[100,0,0]:pool.srStreak===9?[pool.rates.UR,100-pool.rates.UR,0]:ranks.map(k=>pool.rates[k])
  const weights=rate.map((n,i)=>groups[i].length?n:0)
  if(!weights.some(Boolean))groups.forEach((g,i)=>weights[i]=g.length)
  const total=weights.reduce((a,b)=>a+b)
  return {groups,percent:weights.map(w=>100*w/total)}
}
const rounded=n=>+n.toFixed(4)
function readRates(el){
  const bar=q(el,'.hs-ratebar')
  assert.deepEqual(bar.querySelectorAll('.hs-rank').map(n=>n.textContent),ranks)
  return bar.querySelectorAll('b').map(n=>numbers(n)[0])
}
function checkPreview(ui,pool){
  const {groups,percent}=distribution(pool,ui.ctx.people)
  const preview=q(ui.dialog,'.hs-preview')
  assert.deepEqual(readRates(preview),percent.map(rounded))
  const rows=q(preview,'.hs-roster').querySelectorAll('div')
  assert.equal(rows.length,ui.ctx.people.length)
  for(const p of ui.ctx.people){
    const row=rows.find(node=>q(node,'span').textContent===p.name)
    const k=ranks.indexOf(p.rank)
    assert.deepEqual(numbers(q(row,'b')),groups[k].includes(p.id)?[rounded(percent[k]/groups[k].length)]:[])
  }
}
function checkOdds(ui){
  const {pool,env}=ui
  const {percent}=distribution(pool,ui.ctx.people)
  assert.deepEqual(readRates(ui.view),percent.map(rounded))
  assert.deepEqual(ranks.map(k=>rounded(env.Pool.odds(pool)[k])),percent.map(rounded))
  for(const [name,streak,len] of [['SSR',pool.srStreak,10],['UR',pool.noUR,20]]){
    const row=ui.view.querySelectorAll('.hs-track').find(node=>node.classList.contains('hs-'+name))
    assert.deepEqual(numbers(q(row,'b')),[len-streak])
    assert.equal(row.querySelectorAll('i').length,len)
    assert.equal(row.querySelectorAll('.hs-on').length,streak)
  }
  assert.deepEqual(numbers(q(q(ui.view,'.hs-wallet'),'b')),[pool.tickets])
  assert.equal(!!ui.find('one').disabled,pool.tickets<1)
  if(!ui.ctx.mission)assert.equal(!!ui.find('ten').disabled,pool.tickets<10)
  ui.click('rates')
  checkPreview(ui,pool)
  if(ui.ctx.mission)assert.ok(!ui.find('apply')&&!ui.dialog.querySelector('input'))
  ui.click('close')
}
function edit(ui,values){
  const inputs=ranks.map(k=>q(ui.dialog,'[name="'+k+'"]'))
  inputs.forEach((node,i)=>node.value=String(values[i]))
  inputs[0].dispatch('input')
}

// 单抽三种稀有度。检查动画完成、画布缩放、立绘预载和没有重复的揭晓。
for(const [r,id] of [[0,4],[0.1,3],[0.95,8]]){
  const ui=game({random:[r]}).open()
  checkOdds(ui)
  const [draw]=buy(ui)
  assert.equal(draw.id,id)
  assert.ok(draw.fresh)
  assert.ok(ui.find('unseal')&&ui.find('skip'))
  assert.deepEqual(ui.preloads,[ui.ctx.asset('asset'+id+'.webp')])
  const canvas=q(ui.view,'canvas')
  ui.clock.tick(560)
  assert.ok(ui.paint.frames>0)
  canvas.clientWidth=3900
  canvas.clientHeight=2700
  ui.clock.tick(3000)
  assert.ok(ui.paint.transforms>=2)
  assert.ok(canvas.width*canvas.height<=2500000)
  assert.ok(ui.paint.gradients>0&&ui.paint.depth===0)
  assert.equal(ui.clock.pending,0)
  assert.equal(ui.rngCalls,2)
  assert.equal(ui.sounds.filter(k=>k===draw.rank).length,1)
  profile(ui,draw)
  checkXP(ui,0,0)
  assert.ok(!ui.find('one')&&ui.find('earn'))
  history(ui)
  ui.click('back')
  checkOdds(ui)
  ui.leave()
}

// 十连全部抽到同一位伙伴。她在结契前已经通过试炼和远征获得过经验。
{
  const ui=game({random:[0]})
  ui.pool.tickets=10
  ui.state.xp[4]=85
  ui.open()
  const pulls=buy(ui,10)
  assert.deepEqual(pulls.map(x=>x.id),Array(10).fill(4))
  assert.equal(pulls.filter(x=>x.fresh).length,1)
  assert.equal(ui.pool.copies[4],9)
  assert.equal(ui.preloads.length,1)
  ui.clock.tick(2600)
  const verify=i=>{
    const xp=85+i*30
    profile(ui,pulls[i])
    checkXP(ui,i?xp-30:xp,xp)
  }
  for(let i=0;i<10;i++){
    verify(i)
    assert.equal(q(ui.view,'.hs-path').querySelectorAll('.seen').length,i+1)
    assert.ok(!ui.find('one')&&!ui.find('ten'))
    if(i%2===0)ui.click('next')
    else assert.ok(ui.key(i%3===0?' ':'ArrowRight').defaultPrevented)
  }
  checkGrid(ui,pulls,0)
  for(let i=9;i>=0;i--){
    ui.click('pick-'+i)
    checkGrid(ui,pulls,i)
    verify(i)
    assert.equal(ui.document.activeElement,ui.find('pick-'+i))
  }
  history(ui)
  assert.equal(ui.calls.length,1)
  assert.equal(ui.pool.tickets,0)
  assert.equal(ui.ctx.xp(4),355)
  assert.equal(ui.rngCalls,20)
  ui.click('enlist')
  assert.deepEqual(ui.routes,[['frontier',4]])
  ui.leave()
}
console.log('单抽三种稀有度与十连重复伙伴逐张升级、再选卡、动画缩放和预载通过。')

// 逐张翻牌只影响展示状态。揭晓方式、查看次序和跳过操作不影响结算。
{
  const ui=game({random:[0]})
  ui.pool.tickets=20
  ui.open()
  const pulls=buy(ui,10)
  const saved=JSON.stringify(ui.saved)
  ui.click('unseal')
  const flipped=new Set([0])
  function checkSeen(i) {
    flipped.add(i)
    profile(ui,pulls[i])
    checkXP(ui,Math.max(0,i-1)*30,i*30)
    assert.equal(q(ui.view,'.hs-path').querySelectorAll('.seen').length,flipped.size)
    for(let k=0;k<10;k++) {
      if(flipped.has(k))assert.ok(ui.find('pick-'+k))
      else {
        const seal=ui.find('turn-'+k)
        assert.ok(seal && q(seal,'.hs-back'))
        assert.ok(!seal.querySelector('img')&&!seal.querySelector('.hs-rank'))
        assert.equal(seal.getAttribute('aria-label'),'翻开第 '+(k+1)+' 张契约牌')
      }
    }
    assert.equal(ui.rngCalls,20)
    assert.equal(JSON.stringify(ui.saved),saved)
  }
  checkSeen(0)
  for(const i of [9,5,7]) {ui.click('turn-'+i);checkSeen(i)}
  ui.click('pick-9')
  checkSeen(9)
  ui.click('next')
  checkSeen(1)
  ui.click('turn-4')
  ui.key('ArrowRight')
  flipped.add(4)
  checkSeen(6)
  ui.click('skip')
  checkGrid(ui,pulls,0)
  assert.equal(ui.view.querySelectorAll('.hs-flip').length,3)
  assert.ok(q(ui.view,'.hs-tally').textContent.includes('经验 +270'))
  assert.equal(JSON.stringify(ui.saved),saved)
  buy(ui,10)
  ui.click('unseal')
  assert.equal(ui.view.querySelectorAll('.hs-hidden').length,9)
  assert.equal(ui.pool.tickets,0)
  assert.equal(ui.writes.length,2)
  ui.leave()
}
console.log('乱序揭晓、回看和跨尾牌续翻均按原次序结算，新十连不继承上次翻牌。')

// 直接运行演出控制器，完成时不依赖外部解绑。覆盖正常末帧、后台页、无画布和主动取消。
for(const mode of ['visible','background','canvas-fallback','stop']){
  const ui=game({noCanvas:mode==='canvas-fallback'})
  const view=ui.document.createElement('div')
  let ready=0
  const stop=ui.env.Ritual.run(view,[{id:4,rank:'UR'},{id:3,rank:'SSR'},{id:5,rank:'SR'}],{
    asset:n=>n,sfx:k=>ui.sounds.push(k),onReady:()=>ready++
  })
  if(mode==='stop'){
    ui.clock.tick(500)
    stop()
  }
  ui.clock.tick(3500,mode!=='background')
  ui.clock.tick(4000)
  assert.equal(ready,mode==='stop'?0:1,mode)
  assert.equal(ui.clock.pending,0)
  if(mode==='visible')assert.ok(ui.paint.gradients>0)
  if(mode==='background'||mode==='canvas-fallback')assert.equal(ui.paint.frames,0)
  stop()
  stop()
  assert.equal(ui.rngCalls,0)
}

// 与抽取结果解耦的 Blender 信封。延迟解码先用静帧，尺寸错误不能取到相邻格或阻止揭晓。
for (const mode of ['ready','late','wrong','unavailable']) {
  const ui=game(), view=ui.document.createElement('div')
  let finished=0
  ui.env.Ritual.run(view,[{rank:'SSR',id:1}],{asset:n=>n,sfx(){},onReady:()=>finished++})
  const atlas=q(view,'.hr-atlas'),cover=q(view,'.hr-post')
  assert.equal(cover.getAttribute('src'),'post.webp')
  assert.equal(atlas.getAttribute('src'),'post-open.webp')
  Object.assign(cover,{complete:true,naturalWidth:384,naturalHeight:384})
  Object.assign(atlas,{complete:mode==='ready'||mode==='wrong',naturalWidth:mode==='wrong'?448:3584,naturalHeight:2688})
  ui.clock.tick(640)
  if(mode==='late')atlas.complete=true
  ui.clock.tick(2500)
  const frames=ui.paint.letters
  assert.equal(finished,1)
  assert.equal(ui.clock.pending,0)
  assert.ok(frames.length>40)
  assert.equal(frames[0],mode==='ready'?0:-1)
  assert.equal(frames.at(-1),mode==='wrong'||mode==='unavailable'?-1:47)
  assert.ok(frames.every((v,i)=>Number.isInteger(v) && v<=47 && (!i||v>=frames[i-1])))
  assert.equal(ui.paint.depth,0)
  assert.equal(ui.rngCalls,0)
}
// 中途离开、重新打开和页面刷新。实际保存必须先于第一帧，未揭晓的牌可从正式记录查到。
for(const delay of [0,640,1680,2200,2450]){
  const ui=game({random:[.93,.91,.25,.75,.02,.16,.87,.46]})
  ui.pool.tickets=13
  ui.open()
  buy(ui,10)
  const expected=copy(ui.pool)
  const stored=ui.saved
  ui.clock.tick(delay)
  if(delay===2450)assert.ok(ui.find('next'))
  else assert.ok(ui.find('unseal'))
  const before=ui.paint.frames,soundCount=ui.sounds.length
  ui.env.G.back()
  assert.ok(!ui.document.querySelector('.hs-pool'))
  assert.equal(ui.clock.pending,0)
  ui.clock.tick(5000)
  assert.equal(ui.paint.frames,before)
  assert.equal(ui.sounds.length,soundCount)
  assert.equal(ui.saved,stored)
  assert.deepEqual(copy(ui.pool),expected)
  const restart=game({saved:stored})
  for(const loaded of [ui,restart]){
    loaded.open()
    assert.deepEqual(copy(loaded.pool),expected)
    checkOdds(loaded)
    history(loaded)
    assert.equal(loaded.saved,stored)
    loaded.leave()
  }
}

// 手动启封、直接跳过、走到一半再全部揭晓、按键连发和减少动态效果。
for(const mode of ['skip','escape','unseal','keyboard','quick','reduced','noRitual','noCanvas']){
  const ui=game({random:[.93,.9,.25,.75,.01,.16,.87,.46],reduced:mode==='reduced',noRitual:mode==='noRitual',noCanvas:mode==='noCanvas'})
  ui.pool.tickets=20
  ui.open()
  if(mode==='quick'){
    ui.click('quick')
    assert.equal(ui.find('quick').getAttribute('aria-pressed'),'true')
    assert.equal(game({saved:ui.saved}).pool.quick,true)
  }
  const pulls=buy(ui,10)
  if(['quick','reduced','noRitual'].includes(mode)){
    assert.equal(ui.preloads.length,0)
    assert.ok(!ui.view.querySelector('canvas'))
  }else if(mode==='noCanvas'){
    ui.clock.tick(3000)
    assert.ok(ui.find('next'))
    ui.click('skip')
  }else{
    ui.clock.tick(560)
    assert.ok(!ui.key('Enter',{repeat:true}).defaultPrevented)
    assert.ok(!ui.key(' ',{ctrlKey:true}).defaultPrevented)
    assert.ok(ui.find('unseal'))
    if(mode==='unseal'||mode==='keyboard'){
      if(mode==='unseal')ui.click('unseal')
      else ui.key('Enter')
      profile(ui,pulls[0])
      ui.click('next')
      profile(ui,pulls[1])
    }
    if(mode==='escape'||mode==='keyboard')assert.ok(ui.key('Escape').defaultPrevented)
    else ui.click('skip')
  }
  const best=pulls.findIndex(draw=>draw.rank==='UR'&&draw.fresh)
  assert.ok(best>0)
  checkGrid(ui,pulls,best)
  const count=ui.sounds.length
  ui.clock.tick(5000)
  assert.equal(ui.sounds.length,count)
  assert.equal(ui.calls.length,1)
  assert.equal(ui.writes.length,mode==='quick'?2:1)
  assert.equal(ui.clock.pending,0)
  assert.equal(ui.pool.tickets,10)
  assert.equal(ui.rngCalls,20)
  ui.key('Escape')
  checkOdds(ui)
  ui.leave()
}
for(const action of ['unseal','skip','escape']){
  const ui=game().open()
  const [draw]=buy(ui)
  if(action==='escape')ui.key('Escape')
  else ui.click(action)
  assert.equal(ui.clock.pending,0)
  profile(ui,draw)
  ui.click('invite')
  assert.deepEqual(ui.routes,[['night',draw.id]])
  ui.leave()
}
console.log('演出末帧与兜底只通知一次。已测五个时点的离开与刷新、跳过、快速揭晓和减少动态效果。')

// 主线调用真实 afterDraw 和 proceed。抽到主战本人时必须换成另一位可用伙伴。
for(const [lead,roll,expected] of [[1,.01,4],[2,.90,8],[3,.10,1]]){
  const ui=game({random:[roll]})
  ui.env.G.start(lead)
  ui.env.G.prep()
  assert.ok(ui.ctx.mission)
  assert.ok(!ui.find('ten')&&!ui.find('switch')&&!ui.find('quick'))
  checkOdds(ui)
  const [draw]=buy(ui)
  assert.equal(ui.state.runs[lead].support,expected)
  assert.equal(ui.state.runs[lead].phase,'prep')
  assert.ok(ui.pool.owned.includes(expected)&&expected!==lead)
  const reloaded=game({saved:ui.saved})
  reloaded.env.G.start(lead)
  assert.equal(reloaded.document.body.className,'mode-prep')
  assert.equal(reloaded.state.runs[lead].support,expected)
  assert.equal(reloaded.calls.length,0)
  assert.deepEqual(copy(reloaded.pool),copy(ui.pool))
  ui.click('skip')
  profile(ui,draw)
  assert.ok(ui.find('go')&&!ui.find('one')&&!ui.find('ten')&&!ui.find('enlist'))
  ui.click('go')
  assert.equal(ui.document.body.className,'mode-prep')
  assert.equal(ui.calls.length,1)
  assert.equal(ui.pool.tickets,0)
  ui.leave()
}
// 已扣信时重复进入支援招募只显示最近结果。没有信也没有历史时可直接编队。
{
  const ui=game().open()
  const [draw]=buy(ui)
  ui.env.G.summon(true)
  profile(ui,draw)
  assert.ok(ui.find('go')&&!ui.find('one'))
  assert.equal(ui.calls.length,1)
  ui.leave()
  const zero=game()
  zero.pool.tickets=0
  zero.env.G.start(1)
  zero.env.G.prep()
  assert.equal(zero.document.body.className,'mode-prep')
  assert.equal(zero.state.runs[1].support,2)
  assert.equal(zero.calls.length,0)
  zero.leave()
}
console.log('三位主角的任务支援、本人回避、刷新转入编队和无余额继续通过。')

// 所有可能的额外持有集合，含远征赠送绯雪、某稀有度全部入队和所有剩余权重都是零。
// 对每个有效稀有度取区间中点，再逐个定位其成员。随机源端点也必须返回有效伙伴。
{
  const ui=game().open()
  const P=ui.env.Pool
  let checked=0
  for(let mask=0;mask<64;mask++){
    const owned=[1,2]
    for(let i=0;i<6;i++)if(mask&(1<<i))owned.push(i+3)
    for(const [UR,SSR,SR] of [[5,30,65],[100,0,0],[0,100,0],[0,0,100],[.01,35.55,64.44]]){
      Object.assign(ui.pool,P.initial(),{owned,rates:{UR,SSR,SR}})
      ui.open()
      checkOdds(ui)
      const {groups,percent}=distribution(ui.pool,ui.ctx.people)
      assert.ok(Math.abs(percent.reduce((a,b)=>a+b)-100)<1e-8)
      const probe=(x,y)=>{
        const pool=copy(ui.pool)
        const vals=[x,y]
        const [r]=P.draw(pool,1,()=>vals.shift())
        assert.equal(r.fresh,owned.length<8)
        assert.equal(r.fresh,!owned.includes(r.id))
        assert.ok(pool.owned.includes(r.id))
        assert.equal(person(ui,r.id).rank,r.rank)
        assert.equal(pool.tickets,0)
        checked++
        return r.id
      }
      let sum=0
      groups.forEach((ids,i)=>{
        if(percent[i]>0)ids.forEach((id,j)=>assert.equal(probe((sum+percent[i]/2)/100,(j+.5)/ids.length),id))
        sum+=percent[i]
      })
      probe(0,0)
      probe(1-Number.EPSILON,1-Number.EPSILON)
    }
  }
  ui.leave()
  console.log('64 种持有集合 × 5 组概率的逐人预告及',checked,'次定点首抽通过。')
}

// 无效编辑不写入，默认值也要确认后才生效。每一抽可从主界面和概率弹窗交叉核对。
{
  const ui=game({random:[.98]})
  ui.pool.tickets=50
  ui.open()
  ui.click('rates')
  const base=copy(ui.pool)
  for(const bad of [[-1,36,65],[101,0,0],[.001,29.999,70],[2,28,60],['',30,70],[0,0,0]]){
    edit(ui,bad)
    const b=ui.find('apply')
    assert.ok(b.disabled)
    assert.ok(ui.dialog.querySelector('.hs-error'))
    b.disabled=false
    b.click()
    assert.ok(ui.dialog.open)
    assert.deepEqual(copy(ui.pool),base)
    assert.equal(ui.writes.length,0)
  }
  edit(ui,[12.34,56.78,30.88])
  assert.ok(!ui.find('apply').disabled)
  checkPreview(ui,{...base,rates:{UR:12.34,SSR:56.78,SR:30.88}})
  ui.click('default')
  checkPreview(ui,base)
  edit(ui,[0,0,100])
  ui.click('apply')
  assert.deepEqual(copy(ui.pool.rates),{UR:0,SSR:0,SR:100})
  assert.equal(ui.writes.length,1)
  ui.click('quick')
  for(let i=1;i<=10;i++){
    checkOdds(ui)
    if(i===10){
      ui.click('rates')
      edit(ui,[7.5,91.5,1])
      checkPreview(ui,{...ui.pool,rates:{UR:7.5,SSR:91.5,SR:1}})
      ui.click('close')
    }
    const [draw]=buy(ui)
    assert.equal(draw.rank,i===10?'SSR':'SR')
    assert.equal(draw.pity,i===10?'SSR+':undefined)
    profile(ui,draw)
    ui.click('back')
  }
  // 单抽与十连共用计数。第 20 抽同时满足两个条件时以 UR 为准。
  for(let j=0;j<4;j++){
    checkOdds(ui)
    const ten=buy(ui,10)
    const expected=j%2===0?'UR':'SSR'
    assert.ok(ten.slice(0,9).every(r=>r.rank==='SR'))
    assert.equal(ten[9].rank,expected)
    assert.equal(ten[9].pity,expected==='UR'?'UR':'SSR+')
    checkGrid(ui,ten,9)
    ui.click('back')
  }
  checkOdds(ui)
  history(ui)
  assert.equal(ui.pool.history.length,40)
  assert.equal(ui.pool.history.at(-1).no,11)
  assert.equal(ui.rngCalls,100)
  assert.equal(ui.calls.length,14)
  assert.equal(ui.pool.tickets,0)
  const loaded=game({saved:ui.saved}).open()
  assert.deepEqual(copy(loaded.pool),copy(ui.pool))
  checkOdds(loaded)
  loaded.leave()
  ui.leave()
}
// 剩最后一抽就到 UR 时，编辑基础概率也不会清空保底。
{
  const ui=game({random:[.99]})
  ui.pool.tickets=20
  ui.env.Pool.draw(ui.pool,19,()=>.99)
  ui.open()
  checkOdds(ui)
  ui.click('rates')
  edit(ui,[0,100,0])
  checkPreview(ui,{...ui.pool,rates:{UR:0,SSR:100,SR:0}})
  ui.click('apply')
  assert.equal(ui.pool.noUR,19)
  assert.equal(ui.pool.srStreak,9)
  checkOdds(ui)
  const [draw]=buy(ui)
  assert.equal(draw.rank,'UR')
  assert.equal(draw.pity,'UR')
  ui.click('skip')
  profile(ui,draw)
  ui.click('back')
  checkOdds(ui)
  ui.leave()
}

// 预算不足时，禁用态和控制器各自都要能拦住扣除。
for(const balance of [0,1,9]){
  const ui=game()
  ui.pool.tickets=balance
  ui.open()
  const snapshot=copy(ui.pool)
  for(const n of [-1,0,1.5,10,Number.MAX_SAFE_INTEGER+1])assert.equal(ui.env.Pool.draw(ui.pool,n).length,0)
  checkOdds(ui)
  for(const action of balance===0?['one','ten']:['ten']){
    const b=ui.find(action)
    assert.ok(b.disabled)
    b.click()
    b.disabled=false
    b.click()
  }
  assert.deepEqual(copy(ui.pool),snapshot)
  assert.equal(ui.calls.length+ui.writes.length+ui.rngCalls,0)
  ui.click('earn')
  assert.deepEqual(ui.routes,[['frontier',undefined]])
  ui.leave()
}
console.log('概率设置的合法值、无效值、首抽预告、双重保底、最近四十抽和余额不足通过。')

// 试抽必须连经验、保底、记录、快速设置、退出后的概率一起隔离。
{
  const ui=game({random:[.99]})
  ui.pool.tickets=20
  ui.env.Pool.draw(ui.pool,19,()=>.99)
  ui.open()
  const formal=copy(ui.state)
  const trial=ui.env.Pool.initial()
  trial.tickets=Infinity
  trial.rates={UR:0,SSR:0,SR:100}
  ui.click('switch')
  ui.click('rates')
  edit(ui,[0,0,100])
  checkPreview(ui,trial)
  ui.click('apply')
  ui.click('quick')
  for(let i=0;i<5;i++){
    const draws=ui.env.Pool.draw(trial,10,()=>.99)
    ui.click('ten')
    checkGrid(ui,draws,9)
    assert.ok(ui.view.querySelector('.hs-demo-note')&&!ui.view.querySelector('.hs-grow'))
    for(const action of ['earn','enlist','invite'])assert.ok(!ui.find(action))
    ui.click('back')
    history(ui,trial)
  }
  ui.click('history')
  ui.click('clear')
  history(ui,{history:[]})
  ui.click('rates')
  checkPreview(ui,{...trial,history:[],owned:[1,2],draws:0,noUR:0,srStreak:0})
  ui.click('close')
  ui.click('switch')
  checkOdds(ui)
  assert.deepEqual(copy(ui.state),formal)
  assert.equal(ui.calls.length+ui.writes.length,0)
  assert.equal(ui.find('quick').getAttribute('aria-pressed'),'false')
  ui.click('switch')
  ui.click('one')
  assert.ok(ui.find('unseal'))
  ui.key('Escape')
  ui.key('Escape')
  ui.key('Escape')
  checkOdds(ui)
  assert.equal(ui.calls.length+ui.writes.length,0)
  assert.deepEqual(copy(ui.state),formal)
  const [draw]=buy(ui)
  assert.equal(draw.pity,'UR')
  assert.equal(draw.no,20)
  ui.leave()
}

// 回调同步重入时旧按钮仍在屏幕上，不能再次结算，亦不能在已卸载的界面启动演出。
for(const n of [1,10]){
  const clickAgain=ui=>ui.find(n===1?'one':'ten')?.click()
  const ui=game({onReward:clickAgain,onSave:clickAgain})
  ui.pool.tickets=2*n
  ui.open()
  const previous=ui.find(n===1?'one':'ten')
  buy(ui,n)
  previous.click()
  assert.equal(ui.pool.tickets,n)
  ui.click('skip')
  ui.clock.tick(5000)
  assert.equal(ui.calls.length,1)
  assert.equal(ui.writes.length,1)
  assert.equal(ui.rngCalls,2*n)
  buy(ui,n)
  ui.clock.tick(3200)
  assert.equal(ui.calls.length,2)
  assert.equal(ui.pool.tickets,0)
  ui.leave()
}
for(const callback of ['onReward','onSave']){
  const ui=game({[callback]:u=>u.env.G.home()}).open()
  buy(ui)
  assert.equal(ui.document.body.className,'mode-home')
  assert.equal(ui.preloads.length+ui.clock.pending,0)
  ui.clock.tick(5000)
  assert.equal(ui.paint.frames,0)
  assert.equal(ui.writes.length,1)
  assert.equal(ui.pool.tickets,0)
  assert.deepEqual(copy(game({saved:ui.saved}).pool),copy(ui.pool))
}
console.log('试抽独立、正式召唤回调重入与同步退出通过。共核验',awards,'笔正式结算。')
