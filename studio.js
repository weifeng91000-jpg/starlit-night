// Only the dressing room and an expanded weapon request Three.js.
;(() => {
  let ready
  const registered=()=>typeof window.StarRoom?.mount==='function'&&typeof window.StarRoom?.armory==='function'
  function load() {
    if (registered()) return Promise.resolve()
    if (!ready) ready = new Promise((resolve, reject) => {
      if (window.loadRoomBundle) {
        window.loadRoomBundle()
        return resolve()
      }
      const el = document.createElement('script')
      el.src = 'character.js'
      el.onload = () => {el.remove();resolve()}
      el.onerror = () => {el.remove();reject(Error('试衣间未能加载'))}
      document.head.append(el)
    }).then(()=>{
      if(!registered())throw Error('3D 组件未能启动')
      delete window.loadRoomBundle
      ready=null
    }).catch(err=>{
      ready=null
      throw err
    })
    return ready
  }
  function mount(app,{mains,queen,asset,st,sfx,wear,home,musicTheme,postcard,toast}){
    const has3dExt=!!(window.StarCrusade&&Wardrobe.keys3d)
    const roster=has3dExt&&queen?[...mains,queen]:mains
    const rawPlaces=window.Campaign?.keepsake?.all(st.campaign||{cleared:0})||[]
    const cs=window.StarCrusade?.loadState?.()
    const crusadeMilestones=[1,3,5,7,9,12]
    const places=cs?rawPlaces.map(p=>{
      const req=crusadeMilestones[p.chapter-1]||12
      const open=!!(p.open||(cs.cleared?.length||0)>=req||cs.cleared?.includes(req))
      return {...p,open,reason:open?'':'通关星夜讨伐第 '+Math.min(4,Math.ceil(p.chapter*2/3))+' 章解锁'}
    }):rawPlaces
    let person=roster.find(p=>p.id===(postcard?.hero||st.featured))||roster[0]
    const outfits=Object.fromEntries(roster.map(p=>[p.id,has3dExt?Wardrobe.current3d(st,p.id):Wardrobe.current(st,p.id)]))
    const keysOf=id=>has3dExt?Wardrobe.keys3d(id):Wardrobe.keys(id)
    const availOf=(id,k)=>has3dExt?Wardrobe.available3d(st,id,k):Wardrobe.available(st,id,k)
    const infoOf=(id,k)=>has3dExt?Wardrobe.info3d(id,k):Wardrobe.catalog[id][k]
    const picOf=(id,k,v)=>has3dExt?Wardrobe.picture3d(asset,id,k,v):Wardrobe.picture(asset,id,k,v)
    const sceneOf=(id,k)=>has3dExt?Wardrobe.scenery3d(asset,id,k,true):Wardrobe.scenery(asset,id,k,true)
    let version=0,live,previous
    app.innerHTML=`<section class="tryst showroom${roster.length>3?' has-four-heroes':''}">
      <div class="show-bg"></div>
      <aside class="tryst-side fitting-side">
        <div class="fit-people" role="group" aria-label="试穿角色">${roster.map(p=>
          `<button data-select="${p.id}" class="${p.id===4?'is-ur':''}"><span>${picOf(p.id,'field','thumb')}${p.id===4?'<em class="fit-ur-tag">UR</em>':''}</span><b>${p.name}</b></button>`).join('')}
        </div>
        <div class="fit-heading"><h2>装扮收藏</h2><small aria-live="polite"></small></div>
        <div class="fit-rack" role="group" aria-label="试穿服装"></div>
        <p class="fit-tips">拖动旋转 · 滚轮或双指缩放 · 双击复位</p>
        <button class="fit-apply">${icon('coat',19)}应用至主页${icon('next',16)}</button>
      </aside>
    </section>`
    const root=app.querySelector('.showroom'),q=s=>root.querySelector(s)
    async function display(){
      const ticket=++version
      const {name,id}=person,key=outfits[id]
      musicTheme?.(id<=3?id:1)
      if(live)previous=live.checkpoint()
      live?.dispose()
      live=null
      root.classList.remove('is-2d-fallback')
      root.dataset.scene=String(id)
      root.dataset.look=key
      q('.show-bg').innerHTML=sceneOf(id,key)
      root.querySelectorAll('[data-select]').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.select===id)))
      const keys=keysOf(id)
      const collected=keys.filter(k=>availOf(id,k)).length
      const lockHint=window.StarCrusade?'讨伐 1-1 首胜解锁':'主线首胜解锁'
      const lockTitle=window.StarCrusade?'通关星夜讨伐 1-1 解锁':'紫弦主线战首胜解锁'
      q('.fit-heading small').textContent=`已解锁 ${collected} / ${keys.length}`
      q('.fit-rack').innerHTML=keys.map(k=>{
        const unlocked=availOf(id,k)
        const info=infoOf(id,k)
        return `<button data-try="${k}" aria-pressed="${k===key}" title="${unlocked?info.name:lockTitle}"><i>${picOf(id,k,'thumb')}</i><span>${info.name}<small>${unlocked?info.location:lockHint}</small></span>${icon(unlocked ? k===key?'check':'next':'lock',17)}</button>`
      }).join('')
      try{
        await load()
        if(ticket!==version)return
        live=window.StarRoom.mount(root,{asset,id,key,name,sfx,previous,places,shootAt:postcard?.garden})
        postcard=null
      }catch(e){
        if(ticket===version)q('.show-bg').insertAdjacentHTML('beforeend','<p class="star-loading">试衣间载入失败，请返回重试。</p>')
        console.warn(e)
      }
    }
    root.onclick=e=>{
      const b=e.target.closest('button')
      if(!b)return
      if (b.dataset.select){
        if(person.id===+b.dataset.select)return
        person=roster.find(p=>p.id===+b.dataset.select)||person
      }else if(b.dataset.try){
        const k=b.dataset.try
        if(k===outfits[person.id])return
        if(!availOf(person.id,k)){
          if(Object.hasOwn(Wardrobe.catalog[person.id]||{},k))wear(person.id,k)
          else toast?.('通关星夜讨伐 1-1 首胜后即可解锁该限定盛装')
          return
        }
        outfits[person.id]=k
        window.StarCrusade?.setWardrobe3d?.(person.id,k)
      }else if(b.matches('.fit-apply')){
        const chosen=outfits[person.id]
        const outfitName=infoOf(person.id,chosen)?.name||''
        window.StarCrusade?.setWardrobe3d?.(person.id,chosen)
        if(person.id<=3&&Object.hasOwn(Wardrobe.catalog[person.id]||{},chosen)){
          if(wear(person.id,chosen))home({soloHero:person.id,outfitName})
        }else if(person.id<=3){
          wear(person.id,'night')
          home({soloHero:person.id,outfitName})
        }else{
          home({soloHero:4,outfitName})
        }
        return
      }else return
      display()
    }
    display()
    return ()=>{version++;live?.dispose()}
  }
  function armory(root,id) {
    let live=true, inspector
    load().then(()=>{
      if (live && root.isConnected) inspector=window.StarRoom.armory(root,id)
    }).catch(err=>{ if(live) console.warn('图鉴使用兵装插画',err) })
    return {dispose(){live=false;inspector?.dispose()}}
  }
  window.Studio={mount,armory,poster:(asset,id,key)=>Wardrobe.picture3d?Wardrobe.picture3d(asset,id,key,'full'):Wardrobe.picture(asset,id,key,'full')}
})()
