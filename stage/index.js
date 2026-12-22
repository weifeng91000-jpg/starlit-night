import * as T from 'three'
import {createHero, trimBuffers} from './model.js'
import {purge} from './silks.js'
import {animate, duration} from './rig.js'
import {showcase} from './showcase.js'
import {sprites} from './partner.js'
import {openShoot,ambient,roomLight} from './shoot.js'

// The weapon catalogue and the fitting room are exclusive views. Reuse one
// renderer for all of them, but never retain an inspector's scene or listeners.
let renderer, current, pending=0, retire, noWebGL=false
const next = new Map()
function graphics(){
 if(renderer)return renderer
 if(noWebGL){const err=new Error('WebGL 2 unavailable');err.noWebGL=true;throw err}
 const probe=document.createElement('canvas')
 if(typeof probe.getContext==='function'){
  const gl=probe.getContext('webgl2')
  if(!gl){noWebGL=true;const err=new Error('WebGL 2 unavailable');err.noWebGL=true;throw err}
  gl.getExtension?.('WEBGL_lose_context')?.loseContext()
 }
 return renderer = new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'})
}

const params = {
 camera:[['face','近景'],['mid','半身'],['full','全身'],['reset','复位']],
 action:[['wave','招手'],['offer','邀舞'],['bow','行礼'],['dance','轻舞'],['heart','抚心'],['allure','媚姿'],['idle','待机']],
 mood:[['smile','浅笑'],['laugh','欢笑'],['wink','眨眼'],['shy','害羞'],['surprise','惊讶'],['focus','认真'],['neutral','自然']]
}
const glyphs = {
 camera:'M5 8h3l1.9-3h4.2L16 8h3q2 0 2 2v8q0 2-2 2H5q-2 0-2-2v-8q0-2 2-2ZM16 13.5a4 4 0 1 1-8 0 4 4 0 1 1 8 0Z',
 action:'M12.5 4a2 2 0 1 1-4 0 2 2 0 1 1 4 0M3 6q7 5 13 1l4-4M11 9l2 5-8 7M13 14l5 1 3 6',
 mood:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM7 11q2-3 4 0m2 0q2-3 4 0m-8 3q3 4 6 0',
 pins:'M12 21S2 15 2 8.7C2 3 8 2 12 7c4-5 10-4 10 1.7C22 15 12 21 12 21ZM7.5 11.5h2l1.5-2 2 5 1.6-3h2',
 weapon:'M4 15l5 5m-4 0-2 2m3-5L17 5l5-2-2 5L8 19M5 3l.7 2.4L8 6l-2.3.7L5 9l-.7-2.3L2 6l2.3-.6Z',
 familiar:'M10 3Q11 10 18 11Q11 12 10 19Q9 12 2 11Q9 10 10 3M19 2v6M16 5h6M18 16v6M15 19h6',
 dew:'M12 3C12 3 6 10.2 6 14.5a6 6 0 0 0 12 0C18 10.2 12 3 12 3Zm-2.2 12.2a2.6 2.6 0 0 0 2.4 2.3',
 peel:'M7 5c3 0 5 2.5 5 5.5S10 16 7 16m10-11c-3 0-5 2.5-5 5.5S14 16 17 16M9 19l3-3 3 3',
 expand:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 exit:'M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6',
}
const symbol=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.6"><path d="${glyphs[k]}"/></svg>`
const clamp=T.MathUtils.clamp
const lerp=T.MathUtils.lerp
const fade=(x,left,right)=>T.MathUtils.smoothstep(x,left,right)
const V=(x,y,z)=>new T.Vector3(x,y,z)
const toolList=[['camera','镜头'],['action','动作'],['mood','表情'],['weapon','招式'],['pins','互动']]
const moves=['head','cheek','shoulder','offer','heart','waist']
const feelings=['surprise','wink','smile','smile','shy','laugh']
const weaponNames=['','星月长弓','潮汐法杖','长柄刃枪','赤龙炎杖']
const cameraFrame=(type,id,key)=>({
 face: (id===3||id===4||key==='bunny')?[1.578,.74]:[1.56,.586],
 mid: (id===3||id===4||key==='bunny')?[1.348,1.27]:[1.329,1.12],
 full: [.896,2.13],
}[type])
function collect(){
 if(pending)return
 // A pending weapon may settle after the retirement timer fires. Only
 // recycle the drawing buffer when neither viewer still owns this canvas.
 if(!current && renderer && !renderer.domElement.parentNode){
   renderer.setPixelRatio(1)
   renderer.setSize(1,1,false)
 }
 trimBuffers(current?.names || [])
 purge(current?.used)
}
function forget(){
 current?.dispose()
 current=null
 renderer?.renderLists.dispose()
 collect()
}
function mount(root,{id,key,name,sfx,previous,asset,places,shootAt}){
 clearTimeout(retire)
 const wrap=document.createElement('div')
 wrap.className='star-stage star-room'
 const labels=window.Gestures.poses[id+'-'+key]?.focus||window.Gestures.focus3d?.[id+'-'+key]||['发饰','脸颊','香肩','手腕','酥胸','腰肢']
 wrap.innerHTML=`
   <div class="star-view" tabindex="0" aria-label="${name}的三维模型，可拖动或用方向键旋转、加减号缩放" role="group">
     <div class="star-ground"></div>
   </div>
   <div class="star-loading" role="status">正在准备${name}的装扮…</div>
   <div class="star-quote" role="status" hidden></div>
   <div class="star-head">
     <button class="star-shot" data-menu="photo" title="进入星港留影">${symbol('camera')}<span>留影</span></button>
     <button class="star-dew" data-menu="dew" aria-pressed="false" title="切换微汗水珠与魅魔契约纹章光泽">${symbol('dew')}<span>水光</span></button>
     <button class="star-peel" data-menu="peel" aria-pressed="false" title="轻解外纱或微褪浴巾" hidden>${symbol('peel')}<span>褪纱</span></button>
     <button class="star-call" data-menu="familiar" aria-label="唤灵 · ${sprites[id]?.name||'灵伴'}" title="唤灵 · ${sprites[id]?.name||'灵伴'}" hidden>${symbol('familiar')}<span>唤灵</span></button>
     <button class="star-expand" data-menu="expand" aria-label="全屏欣赏" title="全屏欣赏">${symbol('expand')}</button>
   </div>
   <div class="star-pins" hidden>${labels.map((l,i)=>`<button class="star-pin" data-hit="${i}" aria-label="触碰${l}"><span></span><b>${l}</b></button>`).join('')}</div>
   <div class="star-tools">
     <div class="star-picker" hidden></div>
     <div class="star-row" role="group" aria-label="3D 互动">${toolList.map(([k,l])=>`<button data-menu="${k}" title="${k==='weapon'?weaponNames[id]:k==='pins'?'互动提示':l}" aria-pressed="false">${symbol(k)}<span>${l}</span></button>`).join('')}</div>
   </div>`
 root.appendChild(wrap)
 const q=s=>wrap.querySelector(s)
 const view=q('.star-view'), picker=q('.star-picker'), marks=q('.star-pins'), bubble=q('.star-quote')
 const loader=q('.star-loading'),panel=document.getElementById('panel')
 const state={act:'idle',age:0,time:current?.id===id?current.clock||0:0,handed:-1,voice:0,vel:0,gazeX:0,gazeY:0,peel:false}
 let alive=true,hero,frame=0,w=0,h=0,now=0,first=true,menu='',pins=false,full=false,dewy=!!previous?.dewy,peeled=false,touchHeat=0,quoteTimer,tapTimer,viewType='mid',mood='neutral',reactMood=null
 if(dewy)q('[data-menu="dew"]')?.setAttribute('aria-pressed','true')
 function syncDew(){
   if(!hero)return
   const level=dewy?0.94:Math.min(0.90,0.24+touchHeat*0.64+(peeled?0.22:0))
   const crestBase=['bunny','towel','night'].includes(key)?0.52:0.0
   const crestLevel=Math.min(1,crestBase+(dewy?0.48:0)+(peeled?0.36:0)+touchHeat*0.42)
   for(const m of Object.values(hero.materials)){
     if(m?.userData?.dew)m.userData.dew.value=level
     if(m?.userData?.crest)m.userData.crest.value=crestLevel
   }
   hero.touchBlush=Math.min(0.92,touchHeat*0.78+(peeled?0.24:0))
 }
 function popHeart(px,py){
   if(px===undefined||py===undefined)return
   const box=wrap.getBoundingClientRect()
   const el=document.createElement('span')
   el.className='star-heart-pop'
   el.textContent='♥'
   el.style.left=(px-box.left)+'px'
   el.style.top=(py-box.top)+'px'
   wrap.appendChild(el)
   setTimeout(()=>el.remove(),920)
 }
 const scene=new T.Scene(), camera=new T.PerspectiveCamera(19,1,.02,26)
 let photo=null
 const target={r:0,y:0,span:1},actual={...target}
 const cursor={x:0,y:0}
 const points = new Map()
 const cast = new T.Raycaster()
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 const buttons=Array.from(wrap.querySelectorAll('[data-menu]'))
 const stacked=matchMedia('(max-width:610px), (max-aspect-ratio:0.83)')
 function chooseCamera(type,reset=false,act=''){
   if(type==='reset'){type='mid';reset=true}
   viewType=type
   const frame=globalThis.StarportRules?.('wardrobe.camera',{id,lens:type,act})
   ;[target.y,target.span]=frame ?? cameraFrame(type,id,key)
   if(reset)target.r=0
   return !!frame
 }
 chooseCamera(previous?.type && previous.type!=='custom' ? previous.type : 'mid')
 if(previous){
   target.r=previous.r
   if(previous.id===id){
     target.y=previous.y
     target.span=previous.span
     viewType=previous.type
     mood=previous.mood
   }
 }
 Object.assign(actual,target)
 function resize(){
   if(!alive)return
   if(!full){
     const area=root.getBoundingClientRect()
     const side=root.querySelector('.tryst-side').getBoundingClientRect()
     let bottom=0
     if(stacked.matches)bottom=Math.max(0,area.bottom-side.top)
     wrap.style.bottom=bottom+'px'
     root.style.setProperty('--stage-height',Math.max(120,area.height-bottom)+'px')
   }else wrap.style.removeProperty('bottom')
   const nw=view.clientWidth,nh=view.clientHeight
   if(!hero||!nw||!nh)return
   if(w===nw&&h===nh)return
   w=nw;h=nh
   camera.aspect=w/h
   camera.updateProjectionMatrix()
   renderer.setPixelRatio(Math.min(2,window.devicePixelRatio||1,Math.sqrt(2950000/w/h)))
   renderer.setSize(w,h,false)
   photo?.refresh()
 }
 const observer=new ResizeObserver(resize)
 ;[root,view,root.querySelector('.tryst-side')].forEach(el=>el&&observer.observe(el))
 const abort=new AbortController()
 const on=(el,ev,fn,options)=>el.addEventListener(ev,fn,{...options,signal:abort.signal})
 on(window,'resize',resize)
 function setFull(enable){
   full=enable
   root.classList.toggle('star-solo',enable)
   document.body.classList.toggle('is-solo',enable)
   const expand=q('.star-expand')
   const text=enable?'退出欣赏':'全屏欣赏'
   expand.innerHTML=symbol(enable?'exit':'expand')
   expand.setAttribute('aria-label',text);expand.title=text
   closeMenu()
   resize()
 }
 function notice(heading,text,ms=3600){
   clearTimeout(quoteTimer)
   bubble.innerHTML=`<small>${heading}</small><span>${text}</span>`
   bubble.hidden=false
   quoteTimer=setTimeout(()=>{bubble.hidden=true},ms)
 }
 function say(line){
   state.voice=line?Math.min(5.1,Math.max(1.1,line.length*.125)):0
 }
 let reactedAt=0
 function play(act,handed=-1,emotion=null){
    state.act=act;state.age=0;state.handed=handed
    reactedAt=0
    reactMood=emotion
    if(act==='weapon')sfx?.('magic')
 }
 function respond(index,handed=-1,px,py){
    const line=window.Gestures.reply(id,key,index)
    const token=id+'-'+key+'-'+index
    const turn=next.get(token)||0
    const plan=globalThis.StarportRules?.('wardrobe.react',{look:key,zone:index,turn})
    const n=plan?.line ?? turn+1
    next.set(token,n%2)
    const act=plan?.act ?? (index===3&&key==='field'?'weapon':moves[index])
    play(act,handed,plan?.mood ?? (act==='weapon'?'focus':feelings[index]))
    hero?.jiggle?.(index===4?1.05:index===2||index===5?.62:.34,handed)
    touchHeat=Math.min(1,touchHeat+(index===4?.34:.22))
    syncDew()
    popHeart(px,py)
    notice(name+' · '+line[0],line[n])
    say(line[n])
    const voiced=window.StarCrusade?.playLobbyVoice?.(window.G?.audioState?.(),asset,id,index)
    if(!voiced)sfx?.('page')
 }
 function meet(){
    if(!hero?.friend)return
    closeMenu()
    setPins(false)
    const details=sprites[id], token='visitor'+id
    const turn=next.get(token)||0
    const plan=globalThis.StarportRules?.('wardrobe.visitor',{look:key,act:state.act,age:state.age,turn})
    const ongoing=plan?.tease ?? (state.act==='familiar' && state.age<4.8)
    let line
    if(ongoing){
      hero.friend.tease()
      const j=plan?.line ?? turn
      next.set(token,1-j)
      line=details.answer[j]
      reactMood=plan?.mood ?? (j?'wink':'laugh')
      reactedAt=state.age
    }else{
      line=details.greet[plan?.line ?? (key==='gala'?2:key==='night'?1:0)]
      play('familiar',-1,plan?.mood ?? 'smile')
    }
    say(line)
    notice(name+' · '+details.name,line,ongoing?2500:3200)
    sfx?.(ongoing?'page':'magic')
 }
 function closeMenu(){
   menu=''
   if(picker){picker.hidden=true;picker.replaceChildren()}
   for(const b of buttons)b.setAttribute('aria-pressed',String((b.dataset.menu==='pins'&&pins)||(b.dataset.menu==='dew'&&dewy)||(b.dataset.menu==='peel'&&peeled)))
 }
 function setPins(value){
   if(!marks)return
   pins=value
   marks.hidden=!pins
   q('[data-menu="pins"]').setAttribute('aria-pressed',String(pins))
   if(pins){chooseCamera('mid',true);target.span=1.47;target.y=1.255;play('idle')}
 }
 function menuTap(key){
    if(key==='photo')return shoot()
    if(key==='expand')return setFull(!full)
    if(key==='dew'){
      dewy=!dewy
      q('[data-menu="dew"]')?.setAttribute('aria-pressed',String(dewy))
      syncDew()
      hero?.jiggle?.(.45,1)
      return
    }
    if(key==='peel'){
      if(!hero?.canPeel)return
      peeled=!peeled
      state.peel=peeled
      q('[data-menu="peel"]')?.setAttribute('aria-pressed',String(peeled))
      touchHeat=Math.min(1,touchHeat+(peeled?.45:.15))
      syncDew()
      hero?.jiggle?.(peeled?.95:.42,1)
      if(peeled){
        play('heart',-1,'shy')
        const peelLines={
          1:key==='towel'?'浴巾要滑下来了……别盯得那么近，水珠都烫热了……':'外纱都被你解开了……只剩这套紫蕾丝，今晚不许再欺负我。',
          2:key==='towel'?'呀……私汤浴巾松开了，胸口都被你看光了……':'潮汐薄纱褪掉了……贴身珍珠蕾丝是不是勒得有点紧？',
          3:key==='towel'?'唔～浴巾滑到这儿可不能再往下扯啦，尾巴都羞直了！':'外褂脱掉啦～只穿酒红蕾丝吊带袜的狐狸，团长喜欢吗？',
          4:key==='towel'?'胆子不小……连本王的私汤浴巾都敢扯松？过来抱紧。':'黑纱卸了……能看到本王贴身蕾丝的人，这世上只有你一个。'
        }
        const line=peelLines[id]||'……只给你一个人看。'
        notice(name+' · '+(key==='towel'?'湿纱微褪':'轻解外纱'),line)
        say(line)
        const voiced=window.StarCrusade?.playLobbyVoice?.(window.G?.audioState?.(),asset,id,4)
        if(!voiced)sfx?.('page')
      }else{
        notice(name+' · 整理衣襟',key==='towel'?'先把浴巾裹好……待会儿回房再随你。':'外纱先披回去一点……心跳还没平复呢。',2400)
        sfx?.('page')
      }
      return
    }
    if(key==='pins'){closeMenu();return setPins(!pins)}
    setPins(false)
    if(key==='familiar')return meet()
    if(key==='weapon'){closeMenu();play('weapon');return}
    if(menu===key)return closeMenu()
    closeMenu()
    menu=key
    q('[data-menu="'+key+'"]').setAttribute('aria-pressed','true')
    picker.innerHTML=params[key].map(([value,label])=>`<button data-pick="${value}" aria-pressed="${{action:state.act,camera:viewType,mood}[key]===value}">${label}</button>`).join('')
    picker.hidden=false
 }
 function shoot(place){
   if(photo||!hero)return
   clearTimeout(tapTimer);clearTimeout(quoteTimer)
   setPins(false)
   bubble.hidden=true
   const previous={full,type:viewType,target:{...target},time:state.time,peel:peeled}
   setFull(true)
   const leave=()=>{
     photo?.dispose()
     photo=null
     Object.assign(state,{time:previous.time,voice:0,gazeX:0,gazeY:0,peel:previous.peel})
     play('idle')
     viewType=previous.type
     Object.assign(target,previous.target)
     Object.assign(actual,target)
     setFull(previous.full)
     first=true
     q('.star-shot').focus({preventScroll:true})
   }
   photo=openShoot({wrap,view,hero,name,asset,symbol,params,sfx,state,target,chooseCamera,zoom,
     room:{scene,camera,renderer},leave,resize,places,place})
   Object.assign(actual,target)
 }
 function pick(value){
   if(menu==='action')play(value)
   if(menu==='mood'){mood=value;reactMood=null}
   if(menu==='camera')chooseCamera(value)
   closeMenu()
 }
 function anchors(){
   const b=hero.joints
   const at=(bone,x,y,z)=>bone.localToWorld(V(x,y,z)).project(camera)
   return [
    at(b.Head,-.095,id===3?.228:.18,.085),at(b.Head,.065,.062,.085),
    at(b.Upper_arm_R,-.03,.018,.019),at(b.Hand_L,0,-.016,0),
    at(b.Chest,.04,.048,.152),at(b.Hips,-.06,.1,.1)
   ]
 }
 function movePins(){
    const pos=anchors()
    const reserved=[]
    for(const [i,node] of Array.from(marks.children).entries()){
       const p=pos[i]
       const side=p.x<-.02?-1:1
       const x=clamp((p.x*.5+.5)*w,side===-1?78:12,w-(side===1?78:12))
       let y=clamp((.5-p.y*.5)*h,22,h-50)
       for(const point of reserved)if(Math.abs(point.x-x)<72&&Math.abs(point.y-y)<31)y=point.y+31
       reserved.push({x,y})
       node.style.left=x+'px';node.style.top=y+'px'
       node.classList.toggle('west',side===-1)
    }
 }
 // Use the hit triangle's *bind-space* coordinates. Touch zones track a hand
 // even when it is posed over the torso, and remain correct after orbiting.
 function hit(px,py){
   if(!hero)return
   const box=view.getBoundingClientRect()
   const ndc=new T.Vector2((px-box.left)/w*2-1,1-(py-box.top)/h*2)
   cast.setFromCamera(ndc,camera)
   const picks=cast.intersectObjects(hero.parts.filter(p=>p.visible),false)
   if(hero.friend?.rack.visible && hero.friend.pivot.scale.x>.5){
     const centre=hero.friend.pivot.getWorldPosition(V())
     const distance=cast.ray.origin.distanceTo(centre)
     if((!picks.length || picks[0].distance>distance-.045) && cast.ray.distanceSqToPoint(centre)<.0121)
       return meet()
   }
   if(!picks.length)return
   const {object,face}=picks[0]
   const {x,y}=new T.Vector3().fromBufferAttribute(object.geometry.attributes.position,face.a)
   const hair= ['snow','sea','luna','blaze'].includes(object.name)
   const part=globalThis.StarportRules?.('wardrobe.mesh',{mesh:object.name,x,y}) ?? (
     /ear|flower|lily/i.test(object.name)||y>1.707 || (hair&&y>1.44)?0:
     object.name==='face'||y>1.49?1:Math.abs(x)>.525?3:
     Math.abs(x)>.116&&y>1.305?2:y>1.166?4:5)
   respond(part,x>0?1:-1,px,py)
 }
 function draw(stamp){
   try{drawFrame(stamp)}catch(error){if(alive)fail(error)}
 }
 function drawFrame(stamp){
   if(!alive||!hero)return
   frame=requestAnimationFrame(draw)
   if(!w||!h||document.hidden||panel?.open||document.body.classList.contains('hiddenui')){now=stamp;return}
   const dt=now?clamp((stamp-now)*.001,0,.085):.016
   now=stamp
   const amount=1-Math.exp(-dt*(points.size?25:12))
   let changed=false
   for(const k of ['r','y','span']){
     if(actual[k]!==target[k])changed=true
     actual[k]=Math.abs(target[k]-actual[k])<.0001?target[k]:lerp(actual[k],target[k],amount)
   }
   if(photo){
     if(!photo.tick(dt)&&!changed&&!first)return
   }else{
     state.time+=dt*(reduce&&state.act==='idle'?.19:1)
     hero.clock=state.time
     if(state.act==='weapon'){
       // Cross the release/contact key on the pose clock. Pausing or
       // changing the pose cannot leave an orphaned sound on a timer.
       const cue=id===1?1.91:(id===2||id===4)?1.61:1.72
       if(state.age<cue&&state.age+dt>=cue)sfx?.('weapon'+(id===4?2:id))
     }
     state.age+=dt; state.voice=Math.max(0,state.voice-dt)
     if(touchHeat>0){touchHeat=Math.max(0,touchHeat-dt*.055);syncDew()}
     if(state.age>duration[state.act])play('idle')
     state.gazeX=lerp(state.gazeX,cursor.x,amount)
     state.gazeY=lerp(state.gazeY,cursor.y,amount)
     state.vel=clamp((target.r-actual.r)*2,-1,1)
     const since=state.age-reactedAt
     state.mood=reactMood && since>.14 && since<1.69 ? reactMood:mood
   }
   const fighting=state.act==='weapon'?fade(state.age,0,.69)*(1-fade(state.age,2.78,3.58)):0
   const dancing=state.act==='dance'?fade(state.age,.04,.95)*(1-fade(state.age,3.66,4.76)):0
   const tending=state.act==='familiar'?fade(state.age,0,.95)*(1-fade(state.age,5.05,6.55)):0
   const size=Math.max(actual.span,Math.min(actual.span*.78,.92)/camera.aspect)
   const span=photo?actual.span:lerp(lerp(lerp(size,Math.max(size,1.5),dancing),Math.max(2.67,2.08/camera.aspect),fighting),Math.max(1.15,1.24/camera.aspect),tending)
   wrap.classList.toggle('uncropped',span>1.92)
   const center=photo?actual.y:lerp(lerp(lerp(actual.y,1.19,dancing),1.129,fighting),1.37,tending)
   const angle=photo?actual.r:actual.r+fighting*([0,.53,.12,-.3,.15][id]||0)+tending*.46
   hero.root.rotation.y=angle
   camera.position.set(0,center,span/(2*Math.tan(camera.fov*Math.PI/360)))
   animate(hero,state,photo?0:dt,first||!!photo)
   renderer.render(scene,camera)
   if(first){first=false;root.classList.add('on-model');loader.hidden=true}
   if(pins)movePins()
   const ground=q('.star-ground')
   ground.style.opacity=String(fade(span,1.85,2.07))
   ground.style.top=((.5+center/span)*100)+'%'
   ground.style.width=(h*.68/span)+'px'
   if(photo)Object.assign(photo.contact,{y:.5+center/span,span,alpha:fade(span,1.85,2.07)})
 }
 function fail(err){
   cancelAnimationFrame(frame)
   if(hero && renderer?.domElement.parentNode===view)renderer.domElement.remove()
   if(!err?.noWebGL)console.error('3D',err)
   photo?.dispose();photo=null
   if(full)setFull(false)
   if(menu)closeMenu()
   if(pins)setPins(false)
   if(hero)scene.remove(hero.root)
   root.classList.remove('on-model')
   root.classList.add('is-2d-fallback')
   hero=null
   loader.textContent='当前未启用 WebGL 3D · 已切换高清原画预览'
   view.insertAdjacentHTML('beforebegin', '<div class="fit-fallback">'+window.Studio.poster(asset,id,key)+'</div>')
   loader.hidden=false
 }
 async function display(){
    pending++
    try{
       graphics()
       const same=current?.id===id&&current.look===key
       const next=same?current:await createHero(id,key)
       if(!alive){if(!same)next.dispose();return}
       if(!same){forget();current=next}
       hero=next
       ambient(hero,roomLight(id))
       syncDew()
       q('.star-call').hidden=!hero.friend
       const peelBtn=q('.star-peel')
       if(peelBtn){
         peelBtn.hidden=!hero.canPeel
         peelBtn.querySelector('span').textContent=key==='towel'?'微褪':'褪纱'
         peelBtn.title=key==='towel'?'微滑湿纱浴巾与高叉裙角':'褪去外层薄纱露出贴身蕾丝吊袜'
         peelBtn.setAttribute('aria-pressed',String(peeled))
       }
       // Skinned vertices move beyond the rest-pose bounds during waves.
       // Raycasting still uses actual deformed triangles for the final hit.
       for (const part of hero.parts) part.boundingSphere=new T.Sphere(V(0,1,0),2)
       scene.add(hero.root)
       renderer.domElement.setAttribute('aria-hidden','true')
       view.appendChild(renderer.domElement)
       w=h=0;resize()
       first=true
       now=0
       draw(performance.now())
       if(shootAt&&places?.some(p=>p.garden===shootAt&&p.open))shoot(shootAt)
    }catch(err){
       if(alive)fail(err)
    }finally{
       pending--; collect()
    }
 }
 const distance=()=>{const [a,b]=points.values();return Math.hypot(a.x-b.x,a.y-b.y)}
 function zoom(factor){
   const prev=target.span
   target.span=clamp(target.span*factor,.41,2.75)
   target.y=clamp(target.y-(target.span-prev)*.52,.52,1.67)
   viewType='custom'
   photo?.moving()
 }
 on(view,'pointerdown',e=>{
    if(e.button!==0||!hero)return
    if(menu){closeMenu();return}
    view.setPointerCapture(e.pointerId)
    const p={x:e.clientX,y:e.clientY,travel:0}
    points.set(e.pointerId,p)
    if(points.size>1)for(const a of points.values())a.travel=100
    view.classList.add('dragging')
 })
 on(view,'pointermove',e=>{
    if(!hero)return
    const box=view.getBoundingClientRect()
    cursor.x=clamp((e.clientX-box.left)/w*2-1,-1,1)
    cursor.y=clamp(1-(e.clientY-box.top)/h*2,-1,1)
    const p=points.get(e.pointerId)
    if(!p)return
    const dx=e.clientX-p.x,dy=e.clientY-p.y,dist=points.size===2?distance():0
    p.travel+=Math.hypot(dx,dy)
    p.x=e.clientX;p.y=e.clientY
    if(p.travel<5)return
    if(points.size===2){if(dist>2)zoom(dist/Math.max(distance(),2));return}
    target.r+=dx/Math.max(230,w)*4.7
    if(photo&&dy)photo.moving()
    target.y=clamp(target.y+dy*target.span/h,.48,1.72)
 })
 on(view,'pointerleave',()=>{cursor.x=cursor.y=0})
 let lastTap=0,lastX,lastY
 function end(e){
    const p=points.get(e.pointerId)
    points.delete(e.pointerId)
    if(!points.size)view.classList.remove('dragging')
    if(photo||!p||p.travel>=6||e.type!=='pointerup')return
    const t=performance.now()
    if(t-lastTap<282&&Math.hypot(p.x-lastX,p.y-lastY)<17){
      clearTimeout(tapTimer);lastTap=0
      chooseCamera('reset');play('idle');return
    }
    lastTap=t;lastX=p.x;lastY=p.y
    clearTimeout(tapTimer)
    tapTimer=setTimeout(()=>hit(p.x,p.y),170)
 }
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])on(view,ev,end)
 on(view,'wheel',e=>{
   if(!hero)return
   e.preventDefault()
   if(Math.abs(e.deltaX)>Math.abs(e.deltaY))target.r+=e.deltaX*.006
   else zoom(Math.exp(clamp(e.deltaY*(e.deltaMode?16:1)*.00165,-.26,.26)))
 },{passive:false})
 on(wrap,'click',e=>{
   const b=e.target.closest('button')
   if(!b)return
   e.stopPropagation()
   const d=b.dataset
   if(d.shot)photo?.tap(d)
   else if(d.menu)menuTap(d.menu)
   else if(d.pick)pick(d.pick)
   else if(d.hit!==undefined){
     const r=b.getBoundingClientRect()
     respond(Number(d.hit),d.hit==='3'?1:-1,r.left+r.width/2,r.top+r.height/2)
   }
 })
 on(view,'keydown',e=>{
   if(!hero||panel?.open||e.altKey||e.ctrlKey||e.metaKey)return
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
     target.r+=e.key==='ArrowRight'?.22:-.22
   }else if(e.key==='ArrowUp'||e.key==='ArrowDown'){
     target.y=clamp(target.y+(e.key==='ArrowUp'?-.075:.075),.48,1.72)
     photo?.moving()
   }else if(e.key==='+'||e.key==='='){
     zoom(.857)
   }else if(e.key==='-'||e.key==='_'){
     zoom(1.167)
   }else if(e.key==='Home'||e.key==='r'||e.key==='R'){
     if(photo)photo.tap({shot:'camera',value:'reset'})
     else{chooseCamera('reset');play('idle')}
   }else if(photo&&photo.key(e)){
     // Handled by photo studio shortcuts ([ / ] / Space)
   }else return
   e.preventDefault()
 })
 on(document,'keydown',e=>{
    if(panel?.open)return
    if(e.key!=='Escape'){
       if(photo&&e.target!==view&&photo.key(e))e.preventDefault()
       return
    }
    if(photo){
       e.preventDefault();e.stopImmediatePropagation()
       photo.escape()
       return
    }
    if(menu||pins||full){
       e.preventDefault();e.stopImmediatePropagation()
       if(menu)closeMenu();else if(pins)setPins(false);else setFull(false)
    }
 },{capture:true})
 resize()
 display()
 return {
    checkpoint:()=>({id,...target,type:viewType,mood,dewy}),
    dispose(){
       if(!alive)return
       alive=false
       cancelAnimationFrame(frame)
       clearTimeout(tapTimer);clearTimeout(quoteTimer)
       abort.abort()
       observer.disconnect()
       photo?.dispose();photo=null
       root.classList.remove('on-model','star-solo')
       document.body.classList.remove('is-solo')
       if(hero)scene.remove(hero.root)
       if(renderer?.domElement.parentNode===view)renderer.domElement.remove()
       wrap.remove()
       clearTimeout(retire)
       retire=setTimeout(forget,23000)
    }
 }
}
window.StarRoom={mount,armory:(root,id)=>showcase(root,id,graphics)}
