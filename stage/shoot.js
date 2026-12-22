import {duration} from './rig.js'
import {fitFrame,formats,focusPoint,printPhoto} from './negative.js'

const defaults=[
 {id:1,label:'星塔薄暮',light:[1.03,.879,.925],edge:[.275,.119,.043]},
 {id:2,label:'白潮回廊',light:[.995,1.028,1.052],edge:[.168,.198,.215]},
 {id:3,label:'枫灯参道',light:[1.06,.917,.805],edge:[.261,.125,.051]}
]
const roomLights={
 1:{light:[1.01,.985,1.025],edge:[.155,.108,.195]},
 2:{light:[.985,1.015,1.03],edge:[.085,.175,.205]},
 3:{light:[1.025,.982,.968],edge:[.195,.112,.082]},
 4:{light:[1.035,.968,.958],edge:[.235,.098,.076]}
}
export const roomLight=id=>roomLights[id]||null
const tones=[
 ['natural','原景',[1,1,1],[1,1,1],[0,0,0],0],
 ['soft','柔光',[.968,.982,1.006],[.72,.78,.86],[.01,.015,.02],.032],
 ['moon','清辉',[.928,.985,1.058],[.86,1.08,1.28],[0,.022,.048],.012],
 ['warm','暖宵',[1.046,.958,.892],[1.24,.92,.68],[.046,.02,0],.018]
]
export function toneLight(scene,key='natural'){
  const base=scene||{light:[1,1,1],edge:[0,0,0]}
  const found=tones.find(t=>t[0]===key)||tones[0]
  if(found[0]==='natural')return {light:[...base.light],edge:[...base.edge]}
  const [,,lm,em,ea,lift]=found
  return {
    light:base.light.map((v,i)=>+(v*lm[i]+lift).toFixed(4)),
    edge:base.edge.map((v,i)=>+(v*em[i]+ea[i]).toFixed(4))
  }
}
// Late chapters can unlock in any order. Preserve the permanent view number
// when a neighbouring location is still locked.
const lights=[
 [[1.07,.907,.849],[.26,.174,.079]], [[.947,1.07,1.092],[.055,.206,.24]],
 [[1.04,1.045,.99],[.146,.196,.155]], [[.989,.943,1.075],[.184,.099,.285]],
 [[1.08,1.056,.98],[.225,.185,.116]], [[1.04,.927,1.003],[.255,.093,.163]]
]
export function studioScenes(places){
  return defaults.concat(places.map(({garden:id,title:label,open,chapter,count,reason})=>{
    const [light,edge]=lights[chapter-1]
    return {id,label,light,edge,chapter,count,locked:!open,reason}
  }))
}
export function pickGarden(id,gardens,place){
  const open=n=>gardens.find(g=>g.id===n&&!g.locked)
  return open(place)||open(id===4?9:id)||open(1)||gardens[0]
}
const instants={wave:1.46,offer:1.72,bow:1.2,dance:2.64,heart:1.71,allure:2.1,weapon:1.8,head:1.01,cheek:1.35,familiar:2.71,idle:1.04}
export function ambient(hero,scene){
  for(const mat of Object.values(hero.materials)){
    mat?.userData?.locationLight?.value.fromArray(scene?.light||[1,1,1])
    mat?.userData?.edgeLight?.value.fromArray(scene?.edge||[0,0,0])
  }
}
const button=(kind,value,label)=>`<button data-shot="${kind}" data-value="${value}" aria-pressed="false">${label}</button>`
const row=(key,label,pairs)=>`<div class="sh-row sh-${key}" role="group" aria-label="${label}">${pairs.map(([n,l])=>button(key,n,l)).join('')}</div>`
const marks={
  leave:'M14 5l-7 7 7 7',
  play:'M7 4l13 8-13 8Z',
  pause:'M8 5v14m8-14v14',
  download:'M12 3v13m-6-6 6 6 6-6M4 16v5h16v-5',
  again:'M3 11a9 9 0 1 1 2 7M3 5v6h6',
  plus:'M4 12h16m-8-8v16',
  minus:'M4 12h16'
}
const icon=k=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-linecap="round" stroke-width="2"><path d="${marks[k]}"/></svg>`

// A temporary view over the same Three.js rig. Shooting is entirely local and
// never equips an outfit, edits the relationship save or requests camera access.
export function openShoot({wrap,view,hero,name,asset,symbol,params,sfx,state,target,chooseCamera,zoom,room,leave,resize,places=[],place}){
  const {id}=hero
  const gardens=studioScenes(places)
  const gardenOf=n=>gardens.find(g=>g.id===n)||gardens[n-1]
  const chosen=gardens.find(g=>g.id===place&&!g.locked)
  const initial=pickGarden(id,gardens,place)
  const count=Math.ceil(gardens.length/3)
  const pageOf=n=>Math.floor((n-1)/3)
  let leaf=pageOf(initial.id)
  const abort=new AbortController()
  const actions=[...params.action.slice(0,-1),['weapon','招式'],...(hero.friend?[['familiar','唤灵']]:[]),['idle','待机']]
  const zone=document.createElement('div')
  const controls=document.createElement('aside')
  const bg=document.createElement('img')
  const paper=document.createElement('dialog')
  const freeze={act:'idle',mood:'smile',garden:initial.id,tone:'natural',format:chosen?2:0,camera:'mid',tab:'garden',age:instants.idle,peel:!!state.peel}
  let playing=false,dirty=true,disposed=false,pending=false,link='',playhead=-1
  const contact={span:1.12,y:1.7,alpha:0}
  const q=s=>controls.querySelector(s)
  const source=n=>asset('view'+n+'.webp')
  function sceneSlot(g){
    const title=g.locked?g.label+'，'+g.reason:g.label
    return `<button data-shot="garden" data-value="${g.id}" aria-label="${title}" aria-pressed="false"${g.locked?' class="sh-wait" aria-disabled="true"':''}>
      <img loading="lazy" alt="" src="${g.locked?asset('isle'+g.chapter+'.webp'):source(g.id)}">
      ${g.locked?' <small>第 '+g.chapter+' 章 · '+g.count+' 印</small>':''}<span>${g.label}</span></button>`
  }
  zone.className='sh-zone'
  zone.setAttribute('aria-hidden','true')
  zone.innerHTML='<span>拖动或方向键旋转升降　·　滚轮缩放　·　[ ] 逐帧定格</span>'
  bg.className='sh-bg'
  bg.alt=''
  bg.draggable=false
  controls.className='sh-controls'
  controls.setAttribute('aria-label','留影操作')
  controls.innerHTML=`
    <div class="sh-heading">
      <button data-shot="leave" aria-label="返回试衣间">${icon('leave')}<span>返回</span></button>
      <h2>${name} <i>✦</i> 留影</h2>
      ${row('format','照片比例',formats.map((f,i)=>[i,f.ratio]))}
    </div>
    <div class="sh-tabs" aria-label="调节选项" role="group">${[['garden','布景'],['act','动作'],['mood','表情']].map(([n,l])=>button('tab',n,l)).join('')}</div>
    <div class="sh-options">
      <section data-choices="garden"><h3>布景</h3>
        <div class="sh-travel"${count===1?' hidden':''}>
          <button data-shot="leaf" data-value="-1" aria-label="上一组布景">${icon('leave')}</button>
          <span aria-live="polite"></span>
          <button data-shot="leaf" data-value="1" aria-label="下一组布景">${icon('leave')}</button>
        </div>
        <div class="sh-row sh-garden" role="group" aria-label="场景">${gardens.map(sceneSlot).join('')}</div>
        ${row('tone','打光氛围',tones.map(([k,l])=>[k,l]))}
      </section>
      <section data-choices="act"><h3>动作</h3>${row('act','选择动作',actions)}</section>
      <section data-choices="mood"><h3>表情</h3>${row('mood','选择表情',params.mood)}</section>
    </div>
    <div class="sh-compose">
      <h3>镜头</h3>
      <div class="sh-lens">${row('camera','镜头距离',params.camera)}
        <button data-shot="zoom" data-value="out" aria-label="拉远镜头">${icon('minus')}</button>
        <button data-shot="zoom" data-value="in" aria-label="拉近镜头">${icon('plus')}</button>
      </div>
      <div class="sh-time">
        <button data-shot="play" aria-label="播放动作">${icon('play')}</button>
        <input type="range" min="0" step=".01" value="1" aria-label="定格动作">
        <span class="sh-clock"></span>
      </div>
    </div>
    <button data-shot="take" class="sh-take" disabled>${symbol('camera')}<strong>拍照</strong><span></span></button>
    <p class="sh-error" role="alert" hidden></p>`
  paper.className='sh-paper'
  paper.setAttribute('aria-label','照片预览')
  paper.innerHTML=`<img alt="${name}的照片"><div class="sh-sign"><strong></strong><small></small></div>
    <div class="sh-buttons"><button data-shot="again">${icon('again')}继续拍摄</button><a>${icon('download')}保存照片</a></div>`
  const shutter=q('.sh-take'),error=q('.sh-error'),controller=q('[data-shot=play]')
  const preview=paper.querySelector('img'),save=paper.querySelector('a')
  const clock=q('.sh-clock'),range=q('input')
  const toggles=Array.from(controls.querySelectorAll('[aria-pressed]'))
  const pages=Array.from(controls.querySelectorAll('[data-choices]'))
  function select(){
    for(const b of toggles){
      if(b.dataset.shot==='garden')b.hidden=pageOf(+b.dataset.value)!==leaf
      const active=String(freeze[b.dataset.shot])===b.dataset.value
      b.setAttribute('aria-pressed',String(active))
    }
    q('.sh-travel span').textContent=['星港','远征 · 一至三章','远征 · 四至六章'][leaf]+'　'+(leaf+1)+' / '+count
    for(const p of pages)p.classList.toggle('sh-active',p.dataset.choices===freeze.tab)
    dirty=true
  }
  function updateLayout(){
    if(disposed)return
    const format=formats[freeze.format]
    const [width,height]=fitFrame(zone.clientWidth,zone.clientHeight,format)
    view.style.setProperty('--shoot-width',width+'px')
    view.style.setProperty('--shoot-height',height+'px')
    bg.style.objectPosition=focusPoint(format,freeze.garden).map(v=>v*100+'%').join(' ')
    q('.sh-take span').textContent=`${format.width} × ${format.height}`
    dirty=true
    resize()
  }
  function applyLight(){
    ambient(hero,toneLight(gardenOf(freeze.garden),freeze.tone))
    dirty=true
  }
  function background(){
    const garden=gardenOf(freeze.garden)
    shutter.disabled=true
    error.hidden=true
    applyLight()
    bg.src=source(garden.id)
    zone.style.setProperty('--garden',`url("${bg.src}")`)
    updateLayout()
  }
  function setPlaying(enable){
    playing=enable
    controller.innerHTML=icon(enable?'pause':'play')
    controller.setAttribute('aria-label',enable?'暂停动作':'播放动作')
  }
  const length=()=>duration[freeze.act]||4.2
  function setTime(position){
    freeze.age=Math.min(length(),Math.max(0,position))
    const step=Math.round(freeze.age*100)
    if(playhead!==step||range.max!==String(length())){
      playhead=step
      range.max=String(length())
      range.value=String(step/100)
      clock.textContent=(step/100).toFixed(2)+' s'
      range.setAttribute('aria-valuetext',`${(step/100).toFixed(2)} 秒，共 ${length()} 秒`)
    }
    dirty=true
  }
  function frame(type,reset=false){
    if(type==='reset') {type='mid';reset=true}
    freeze.camera=type
    const framed=chooseCamera(type,reset,freeze.act)
    if(reset){
      if(freeze.act==='weapon')target.r=[0,.53,.12,-.3,.15][id]||.12
      if(freeze.act==='familiar')target.r=.46
    }
    if(framed)return
    if(type==='mid'){
      if(freeze.act==='familiar'){target.y=1.365;target.span=1.4}
      if(freeze.act==='dance'){target.y=1.19;target.span=1.5}
      if(freeze.act==='allure'){target.y=1.25;target.span=1.26}
      if(freeze.act==='bow'){target.y=1.24;target.span=1.18}
      if(freeze.act==='weapon'){target.y=1.22;target.span=1.65}
    }else if(type==='full'&&freeze.act==='weapon'){
      target.y=1.128;target.span=2.67
    }
  }

  function retake(){
    if(paper.open)paper.close()
    controls.inert=view.inert=false
    if(link)URL.revokeObjectURL(link)
    link=''
    save.removeAttribute('href')
    preview.removeAttribute('src')
    if(!disposed)shutter.focus({preventScroll:true})
  }
  async function take(){
    if(pending||paper.open||shutter.disabled||!bg.naturalWidth)return
    pending=true
    setPlaying(false)
    error.hidden=true
    controls.inert=true
    view.inert=true
    try{
      // Let a just-clicked gesture reach the GPU before copying the frame.
      await new Promise(r=>requestAnimationFrame(r))
      if(disposed)return
      const f=formats[freeze.format]
      const g=gardenOf(freeze.garden)
      const toneNote=freeze.tone==='natural'?'':'·'+(tones.find(t=>t[0]===freeze.tone)?.[1]||'')
      const blob=await printPhoto(room,f,bg,focusPoint(f,freeze.garden),contact)
      if(disposed)return
      link=URL.createObjectURL(blob)
      save.href=link
      save.download=`星夜契约-${name}-${g.label}${toneNote}-${f.width}x${f.height}.png`
      preview.src=link
      preview.alt=`${name} · ${g.label}${toneNote}留影`
      paper.querySelector('strong').textContent=`${name} · ${g.label}${toneNote}`
      paper.querySelector('small').textContent=`PNG　${f.width} × ${f.height}`
      await preview.decode()
      if(disposed)return
      sfx?.('page')
      paper.showModal()
      save.focus({preventScroll:true})
    }catch(err){
      if(disposed)return
      retake()
      console.warn('留影暂不可用',err)
      error.textContent='未能保存画面，请切换比例或场景后重拍。'
      error.hidden=false
    }finally{
      controls.inert=view.inert=paper.open
      pending=false
    }
  }
  function tap({shot,value}){
    if(pending)return
    if(shot==='again')return retake()
    if(shot==='leave')return leave()
    if(shot==='take')return take()
    if(shot==='play'){
      if(!playing&&freeze.age>=length()-.001)setTime(0)
      return setPlaying(!playing)
    }
    if(shot==='camera')frame(value)
    if(shot==='zoom')zoom(value==='in'?.857:1.167)
    if(shot==='leaf'){
      leaf=(leaf+Number(value)+count)%count
      if(bg.complete&&bg.naturalWidth)error.hidden=true
    }
    if(shot==='garden'){
      const garden=gardenOf(Number(value))
      if(!garden)return
      if(garden.locked){
        error.textContent=garden.label+' · '+garden.reason
        error.hidden=false
        return
      }
      freeze.garden=garden.id
      background()
    }
    if(shot==='tone'){freeze.tone=value;applyLight()}
    if(shot==='format'){freeze.format=Number(value);updateLayout()}
    if(shot==='tab')freeze.tab=value
    if(shot==='act'){
      freeze.act=value
      setPlaying(false)
      setTime(instants[value])
      const preset=freeze.camera==='custom'?'mid':freeze.camera
      frame(preset,true)
    }
    if(shot==='mood')freeze.mood=value
    select()
  }
  function tick(dt){
    if(playing){
      setTime(freeze.age+dt)
      if(freeze.age>=length())setPlaying(false)
    }
    if(!dirty)return false
    dirty=false
    Object.assign(state,{photo:true,act:freeze.act,age:freeze.age,mood:freeze.mood,peel:freeze.peel,
      time:3.83+freeze.age,voice:0,gazeX:0,gazeY:0,vel:0,handed:-1})
    return true
  }

  const measure=new ResizeObserver(updateLayout)
  const listen=(el,k,fn)=>el.addEventListener(k,fn,{signal:abort.signal})
  listen(bg,'load',()=>{shutter.disabled=false})
  listen(bg,'error',()=>{error.hidden=false;error.textContent='布景载入失败，请换一处取景。'})
  listen(range,'input',()=>{setPlaying(false);setTime(range.valueAsNumber)})
  listen(paper,'cancel',e=>{e.preventDefault();retake()})
  listen(paper,'close',()=>{controls.inert=view.inert=false})
  view.prepend(bg)
  wrap.classList.add('shooting')
  wrap.append(zone,controls,paper)
  measure.observe(zone)
  background()
  setTime(freeze.age)
  frame('mid',true)
  select()
  q('[data-shot=leave]').focus({preventScroll:true})
  function key(e){
    if(pending||paper.open||e.altKey||e.ctrlKey||e.metaKey)return false
    const tag=e.target?.tagName
    if(e.key==='['||e.key===','){setPlaying(false);setTime(freeze.age-(e.shiftKey?.2:.05));return true}
    if(e.key===']'||e.key==='.'){setPlaying(false);setTime(freeze.age+(e.shiftKey?.2:.05));return true}
    if(e.key===' '&&tag!=='BUTTON'&&tag!=='A'&&tag!=='INPUT'){tap({shot:'play'});return true}
    if(tag==='INPUT')return false
    if(e.key==='+'||e.key==='='){zoom(.857);return true}
    if(e.key==='-'||e.key==='_'){zoom(1.167);return true}
    if(e.key==='Home'||e.key==='r'||e.key==='R'){frame('reset');select();return true}
    return false
  }
  return {
    tap,tick,contact,key,
    moving(){if(freeze.camera!=='custom'){freeze.camera='custom';select()}},
    refresh(){dirty=true},
    escape(){if(paper.open)retake();else if(!pending)leave()},
    dispose(){
      disposed=true
      abort.abort()
      measure.disconnect()
      retake()
      controls.remove()
      view.inert=false
      bg.remove()
      zone.remove()
      paper.remove()
      view.style.removeProperty('--shoot-width')
      view.style.removeProperty('--shoot-height')
      delete state.photo
      wrap.classList.remove('shooting')
      ambient(hero,roomLight(id))
    }
  }
}
