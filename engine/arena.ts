import { symbolKey } from './cardface'
import { cameo, type Medal } from './cameo'
import type { Battlefield, BattleScene, Card, Command, Pose, PublicBoard, SceneProvider, Timing, Viewer } from './contracts'

declare const Engine: new(config: object) => {
  init(path: string): Promise<void>
  preloadFile(src: string, dest: string): Promise<void>
  start(config: object): Promise<void>
}

type Sender = (data: string) => void
type Asset = (name: string) => string
type Stage = PublicBoard['stage'] & {team?: number[], tier?: string}
type Box = {x:number, y:number, r:number, left:number, base:number, k:number}
type Session = {
  id:number, host:HTMLElement, viewer:boolean, active:boolean, initial:object, asset:Asset,
  actor?:Battlefield, keys:Map<string, Medal | null>, source?:string, ready?:()=>void,
  pose?:Pose, quiet?:boolean, selected?:Card|null, observer?:ResizeObserver, selection:number,
  motion?:{serial:number,timing:Timing,hit:boolean} | undefined
}
const canvas=document.createElement('canvas')
canvas.id='starport-stage'
canvas.setAttribute('aria-hidden','true')
let send:Sender|undefined, serial=0, state='Godot 启动中'
let combat:Session|undefined, inspector:Session|undefined
let ticket=0, accepted:boolean|undefined, result:unknown
const counts:Record<string,number>=Object.create(null)
const title=document.title
const current=()=>inspector||combat
const arm=(n:number)=>n===1?'arch':'arm'+n
const cardData=(card:Card|null)=>card?{name:card.name,hero:card.hero||0,element:card.element,
  symbol:symbolKey(card),kind:card.kind,pair:card.pair||0}:{}
const buffers=new Map<string,Uint8Array>()
const requests=new Map<string,Promise<Uint8Array>>()
const transferred=new Set<string>()
const placeAside=()=>{
  canvas.style.cssText='position:fixed;top:0;left:0;opacity:0;pointer-events:none;width:2px;height:2px'
  canvas.width=canvas.height=16
  canvas.tabIndex=-1
  document.body.appendChild(canvas)
}
function output(session:Session, op:string, data:object={}){
  if(current()!==session||!send)return
  send(JSON.stringify({scene:session.id,op,...data}))
}
function off(s:Session) {
  s.observer?.disconnect()
  s.host.classList.remove('ft-actor')
  s.active=false
  if(current()===s){
    output(s,'hide')
    placeAside()
  }
}
function disable(error:unknown){
  console.warn('Godot 未能启动，使用轻量战场',error)
  state='轻量模式'
  globalThis.StarportRules=undefined
  send=undefined
  const s=current()
  if(s)off(s)
  canvas.remove()
}
function layout(s:Session):Box {
  if(!s.actor){
    canvas.width=448; canvas.height=320
    return {x:224,y:160,r:160,left:0,base:0,k:1}
  }
  const pit=s.host.getBoundingClientRect()
  const ratio=Math.max(.75,Math.min(2,Math.max(1.4,window.devicePixelRatio||1),2100/pit.width,1152/pit.height))
  const w=Math.max(2,Math.round(pit.width*ratio)), h=Math.max(2,Math.round(pit.height*ratio))
  if(canvas.width!==w)canvas.width=w
  if(canvas.height!==h)canvas.height=h
  const target=s.actor.enemy.querySelector('.ft-relic')?.getBoundingClientRect()||s.actor.enemy.getBoundingClientRect()
  const party=s.actor.party.getBoundingClientRect()
  const r=Math.max(5,Math.min((target.height||pit.height)*.56*ratio,target.width*.392*ratio,h*.56))
  const x=(target.left-pit.left+target.width/2)*ratio, y=(target.top-pit.top+target.height/2)*ratio
  const above=h>3.91*r&&w<6.5*r
  const left=above?w*.328:Math.min(x-r*.97,(party.right-pit.left)*ratio+Math.min(.42*r,.059*w))
  return {x,y,left:Math.max(w*.159,left),base:above?.184*h:.52*h,r,k:Math.max(.48,Math.min(1.45*ratio,r/101))}
}

async function source(s:Session,key:string,medal:Medal|null) {
  if(medal){
    const image=new Image()
    image.src=s.asset('asset'+medal.id+'.webp')
    await image.decode()
    const face=cameo(image,medal)
    if(!face)throw Error('战徽生成失败')
    const blob=await new Promise<Blob|null>(done=>face.toBlob(done,'image/png'))
    if(!blob)throw Error('战徽不可用')
    return new Uint8Array(await blob.arrayBuffer())
  }
  const response=await fetch(s.source||s.asset(key+'.webp'))
  if(!response.ok)throw Error('缺少战场图片 '+key)
  return new Uint8Array(await response.arrayBuffer())
}

function load(s:Session,key:string,medal:Medal|null=null,choice?:number) {
  if(!key||!send||transferred.has(key))return
  let req=requests.get(key)
  if(!req){
    req=source(s,key,medal)
    requests.set(key,req)
    const clear=()=>requests.delete(key)
    req.then(clear,clear)
  }
  req.then(bytes=>{
    if(!send||s!==current()||transferred.has(key)||(choice!==undefined&&choice!==s.selection))return
    buffers.set(key,bytes)
    try{output(s,'texture',{key})}finally{buffers.delete(key)}
  }).catch(e=>console.warn('战场素材读取失败',key,e))
}
function highlight(s:Session,card:Card|null){
  s.selection++
  s.selected=card
  if(current()!==s||!send)return
  output(s,'focus',{card:cardData(card)})
  if(card){
    if(card.hero)load(s,arm(card.hero))
    load(s,symbolKey(card),null,s.selection)
  }
}

function attach(s:Session){
  if(current()!==s||!send||!s.host.isConnected)return
  s.active=false
  canvas.tabIndex=-1
  canvas.className=s.viewer?'gd-inspector':'ft-stage-canvas'
  canvas.style.cssText='position:absolute;inset:0;width:100%!important;height:100%!important;pointer-events:none;visibility:hidden;object-fit:'+(s.viewer?'contain':'fill')
  s.host.appendChild(canvas)
  output(s,'show',{...s.initial,viewer:s.viewer,box:layout(s)})
  if(typeof ResizeObserver==='function'&&s.actor){
    s.observer=new ResizeObserver(()=>{if(s===current()&&s.host.isConnected)output(s,'resize',{box:layout(s)})})
    s.observer.observe(s.host)
    s.observer.observe(s.actor.enemy)
  }
  for(const [key,medal] of s.keys)load(s,key,medal)
  if(s.viewer)output(s,'pose',{name:s.pose,quiet:s.quiet})
  else highlight(s,s.selected||null)
}

const bridge={
  connectStage(fn:Sender, version:string){
    send=fn
    globalThis.StarportRules=rule
    state='Godot '+version.split('-stable')[0]
    // Godot applies its native project title when the first frame is presented.
    requestAnimationFrame(()=>{document.title=title})
    canvas.dataset.engine=state
    canvas.tabIndex=-1
    const s=current()
    if(s)attach(s)
  },
  outcome(no:number,json:string){if(no===ticket)result=JSON.parse(json)},
  decision(no:number,value:boolean){if(no===ticket)accepted=value},
  take(key:string){return buffers.get(key)},
  cache(key:string,available:boolean){
    if(available)transferred.add(key)
    else transferred.delete(key)
  },
  presented(id:number){
    const s=current()
    if(!s||s.id!==id||!s.host.isConnected||!send)return
    s.active=true
    canvas.style.visibility='visible'
    s.host.classList.add('ft-actor')
    s.ready?.()
  },
  beat(id:number,no:number,phase:string){
    // Let the Godot callback unwind before rebuilding a view or moving the canvas.
    queueMicrotask(()=>{
      const s=combat, m=s?.motion
      if(!s||s.id!==id||!m||m.serial!==no)return
      if(!m.hit){m.hit=true;m.timing.strike()}
      if(phase==='end'&&s.motion===m){s.motion=undefined;m.timing.end()}
    })
  }
}
function request(packet:object){
  if(!send)return undefined
  result=undefined
  try{send(JSON.stringify({...packet,seq:++ticket}))}
  catch(e){disable(e)}
  return result
}
function rule(name:string,data:object) {
  const answer=request({op:'rule',name,data})
  if(answer==null){
    if(!(name in counts))console.warn('规则未响应，使用本地兼容逻辑',name)
    counts[name]??=0
    return undefined
  }
  counts[name]=(counts[name]||0)+1
  return answer
}
function settle(frame:object){
  return request({op:'settle',frame}) as object|undefined
}
function order(b:PublicBoard,c:Command){
  if(!send)return undefined
  if('index' in c && !Number.isSafeInteger(c.index))return false
  accepted=undefined
  try{
    send(JSON.stringify({op:'order',seq:++ticket,order:c,frame:{phase:b.phase,count:b.hand.length,
      energy:b.player.energy||0,canSwap:b.canSwap,canPass:b.canPass!==false}}))
  }catch(e){disable(e)}
  return accepted
}
function create(asset:Asset):BattleScene{
  let scene:Session|undefined,dead=false
  function suspend(){
    if(!scene)return
    scene.motion=undefined
    off(scene)
    if(combat===scene)combat=undefined
    scene=undefined
  }
  return {
    show(board,actor){
      if(dead)return
      suspend()
      if(combat)off(combat)
      const stage:Stage=board.stage, keys=new Map<string,Medal|null>()
      let front='foe'+stage.id, back=''
      if(stage.tier&&stage.team?.length===2){
        const [a,b]=stage.team
        if(!a||!b)return
        const medal=(id:number)=>{
          const key='medal'+(id===a?'Lead':'Ally')+id
          keys.set(key,{key,id,captain:id===a})
          return key
        }
        front=medal(board.intent?.hero===b?b:a)
        back=medal(board.intent?.hero===b?a:b)
        if(board.intent){
          const symbol=symbolKey(board.intent)
          if(symbol)keys.set(symbol,null)
          if(board.intent.hero)keys.set(arm(board.intent.hero),null)
        }
      }else keys.set(front,null)
      for(const id of board.team)keys.set(arm(id),null)
      if(board.reserve)keys.set(arm(board.reserve),null)
      scene=combat={id:++serial,host:actor.container,actor,asset,keys,active:false,viewer:false,selection:0,
        initial:{front,back,hue:board.intent?.element||stage.element,charge:board.enemy.charge,shield:board.enemy.shield,
          boss:!!stage.boss||!!board.master||stage.tier==='crown',attack:cardData(board.intent)}}
      attach(scene)
    },
    select(card){if(scene&&!scene.motion)highlight(scene,card)},
    clash(e,fast,timing){
      const s=scene
      if(!send||!s||s!==current()||!s.active||s.motion)return null
      highlight(s,e.player)
      const id=++serial
      s.motion={serial:id,timing,hit:false}
      output(s,'clash',{serial:id,card:cardData(e.player),fast,ultimate:!!e.player.pair||e.player.kind==='绝技'||!!e.preview.player.spent})
      return ()=>{
        if(s.motion?.serial!==id)return
        s.motion=undefined
        output(s,'cancel',{serial:id})
      }
    },
    suspend, dispose(){dead=true;suspend()}
  }
}
function model(host:HTMLElement,src:string,ready:()=>void,stageId?:number):Viewer{
  const last=current()
  if(last)off(last)
  const front='foe'+(stageId||Number(src.match(/foe(\d+)/)?.[1]))
  const s:Session={id:++serial,host,source:src,asset:()=>src,viewer:true,active:false,selection:0,
    pose:'idle',quiet:!!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,initial:{front},
    keys:new Map([[front,null]]),ready}
  inspector=s
  attach(s)
  return {
    play(name:Pose){s.pose=name;output(s,'pose',{name,quiet:s.quiet})},
    dispose(){if(inspector===s){off(s);inspector=undefined;if(combat)attach(combat)}}
  }
}
async function boot(){
  if(typeof document!=='undefined'){
    const probe=document.createElement('canvas')
    if(typeof probe.getContext==='function'&&!probe.getContext('webgl2')){
      disable('浏览器未启用 WebGL2，自动切换轻量模式')
      return
    }
  }
  placeAside()
  const engine=new Engine({canvas,executable:'web/star',canvasResizePolicy:0,focusCanvas:false,persistentPaths:[],
    onExit:()=>disable('引擎已退出')})
  const local=(window as Window & {media?: Record<string,string>}).media
  if(local && typeof DecompressionStream==='undefined')throw Error('浏览器缺少单文件解压支持，请使用目录版')
  await Promise.all([engine.init('web/star'),engine.preloadFile(local?.['star.pck']||'web/star.pck','star.pck')])
  await engine.start({args:['--main-pack','star.pck','--audio-driver','Dummy']})
}
const provider:SceneProvider={get version(){return state},create,model,order,settle}
Object.assign(window,{StarportDiagnostics:()=>({...counts}),StarportBridge:bridge,StarBattle:Object.freeze(provider)})
canvas.addEventListener('webglcontextlost',()=>disable('WebGL 设备连接已中断'))
boot().catch(disable)
