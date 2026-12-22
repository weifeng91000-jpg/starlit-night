// Image-space eyelids for the four-person painting and non-WebGL portraits.
// Each canvas covers just the eyes. The parent owns the pan, zoom and parallax.
;(() => {
  const ease = n => (n = Math.max(0, Math.min(1,n)), n*n*(3-2*n))
  // A brisk downstroke, a short full seal, then a longer, relaxed opening.
  function beat(ms) {
    if (ms < 0 || ms >= 224) return 0
    if (ms < 72) return ease(ms/72)
    if (ms < 111) return 1
    return 1-ease((ms-111)/113)
  }

  // Inner and outer corners, upper lash and lower rim, sampled skin and liner.
  // Calibrated on the 1344 × 756 original. Coordinates are independent of CSS.
  const cast = [
    {id:1, eyes:[[297,204,275,209,5.9,3.2,'#be8986','#431435'],[318,199,334,193,4.7,3.8,'#c48e86','#411432']]},
    {id:4, eyes:[[534,249,511,245,4.8,5.5,'#f1bc9e','#65182a'],[555,255,574,256,4.9,5.3,'#edb79a','#65182a']]},
    {id:2, eyes:[[747,194,729,201,4.2,3.8,'#e8b099','#432229'],[764,184,783,176,3.8,4.6,'#e0a491','#432229']]},
    {id:3, eyes:[[1057,208,1042,215,5.2,3.4,'#c78f82','#481627'],[1076,198,1097,191,3.8,4.3,'#b57c76','#4b1830']]},
  ]

  // Starter cards without a prepainted counterpart use their own eye geometry.
  const handDrawn={
    'asset8.webp':[1024,1536,462,94,114,74,[[500,140,472,153,8.8,6.5,'#f8bbc0','#611f33'],[532,122,566,112,7,8,'#ffc6c3','#612638']]],
    'asset18.webp':[540,1216,222,211,120,48,[[268,239,233,238,13.5,10.5,'#ffe0c0','#491a1c'],[298,236,332,232,12.8,12,'#ffe2c1','#481a1d']]],
    'asset19.webp':[540,1216,218,190,103,52,[[253,216,226,220,10,10,'#ffd9cc','#40204a'],[280,211,312,203,9,11,'#ffe0d2','#32173a']]],
  }

  function paintEye(ctx, [x,y,u,v,top,low,shade,ink], amount) {
    if (amount <= .012) return
    ctx.save()
    const thickness=Math.max(1,Math.abs(u-x)/20)
    ctx.transform(u-x,v-y,0,1,x,y)
    const edge = -top + amount*(top+low*.64)
    const lid = ctx.createLinearGradient(0,-top*1.46,0,low*1.64)
    lid.addColorStop(0,shade+'00')
    // A translucent rim at the lash roots preserves the painted crease and fringe.
    lid.addColorStop(.10,shade+'65')
    lid.addColorStop(.25,shade)
    lid.addColorStop(.62,shade)
    lid.addColorStop(.8,shade+'ef')
    lid.addColorStop(1,shade+'00')
    ctx.globalAlpha=ease(amount/.32)
    ctx.fillStyle=lid
    ctx.beginPath()
    ctx.moveTo(-.045,0)
    ctx.bezierCurveTo(.11,-top*1.8,.82,-top*1.86,1.045,-.5)
    ctx.quadraticCurveTo(.5,edge*2+low*2.1*ease((amount-.63)/.35),-.045,0)
    ctx.fill()
    // Draw one tapered lash on the moving edge, not an alpha copy of the open eye.
    ctx.beginPath()
    ctx.moveTo(-.035,.12)
    ctx.bezierCurveTo(.29,edge*1.29-thickness,.81,edge*1.26-1.68*thickness,1.13,-1.6*thickness)
    ctx.quadraticCurveTo(1.04,-.35,.93,.5)
    ctx.quadraticCurveTo(.97,.45,1.09,.2)
    ctx.bezierCurveTo(.83,edge*1.29+1.12*thickness,.41,edge*1.27+.8*thickness,-.035,.12)
    const tail=edge*.4
    ctx.moveTo(.84,tail)
    ctx.quadraticCurveTo(.95,tail+.24*thickness,1.07,tail-1.85*thickness)
    ctx.quadraticCurveTo(1.03,tail-.06*thickness,.89,tail+.95*thickness)
    ctx.fillStyle=ink
    ctx.fill()
    ctx.restore()
  }

  let atlas
  function frames(asset) {
    if (!atlas) {
      atlas=new Image()
      atlas.decoding='async'
      atlas.src=asset('blink_atlas.webp')
    }
    return atlas
  }

  // Use the painted half-open frame as a distinct key. Keep the crossfade short
  // so two sets of lashes are not superposed for most of the blink.
  function stamp(ctx, sheet, entry, amount, x, y, w, h) {
    if(entry.length===7) {
      ctx.save()
      ctx.translate(x-entry[2],y-entry[3])
      for(const eye of entry[6]) paintEye(ctx,eye,amount)
      ctx.restore()
      return
    }
    const [,,,,sw,sh,half,sy,shut]=entry
    ctx.save()
    if(amount<.73){
      ctx.globalAlpha=ease((amount-.06)/.32)
      ctx.drawImage(sheet,half,sy,sw,sh,x,y,w,h)
    }
    if(amount>.49){
      ctx.globalAlpha=ease((amount-.49)/.24)
      ctx.drawImage(sheet,shut,sy,sw,sh,x,y,w,h)
    }
    ctx.restore()
  }
  function mount(image,asset,group=false) {
    if (!image?.parentElement || !window.requestAnimationFrame || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const sheet=group ? null : frames(asset)
    const start=performance.now()
    let raf=0, timer=0, disposed=false
    const people=(group ? cast : [{id:4}]).map(({id,eyes},i)=>{
      const layer=document.createElement('canvas')
      layer.style.cssText='position:absolute;display:none;pointer-events:none;'
      layer.setAttribute('aria-hidden','true')
      image.after(layer)
      return {id,eyes,layer,next:start+930+i*810+Math.random()*240}
    })

    function position(person,entry) {
      const {layer,eyes}=person
      const x=eyes ? eyes[0][2]-4 : entry[2], y=eyes ? Math.min(eyes[0][1],eyes[1][3])-11 : entry[3]
      const w=eyes ? eyes[1][2]-x+5 : entry[4], h=eyes ? Math.max(eyes[0][3],eyes[1][1])-y+11 : entry[5]
      const iw=image.naturalWidth, ih=image.naturalHeight
      const sx=image.clientWidth/iw, sy=image.clientHeight/ih
      const style=getComputedStyle(image)
      const fit=style.objectFit
      const s=fit==='contain' ? Math.min(sx,sy) : fit==='cover' ? Math.max(sx,sy) : 0
      const [fx,fy]=style.objectPosition.split(' ').map(n=>parseFloat(n)/100)
      const dx=image.offsetLeft+image.clientLeft+(s ? (image.clientWidth-iw*s)*fx : 0)
      const dy=image.offsetTop+image.clientTop+(s ? (image.clientHeight-ih*s)*fy : 0)
      Object.assign(layer.style,{left:dx+x*(s||sx)+'px',top:dy+y*(s||sy)+'px',width:w*(s||sx)+'px',height:h*(s||sy)+'px'})
      const k=eyes ? 3 : 1
      layer.width=w*k
      layer.height=h*k
      const ctx=layer.getContext('2d')
      if (!ctx) return
      if(eyes) ctx.setTransform(k,0,0,k,-x*k,-y*k)
      person.box={ctx,x,y,w,h,entry}
    }

    function refresh(){for(const p of people){p.box=null;p.layer.style.display='none'}}
    const observer=new ResizeObserver(refresh)
    observer.observe(image)
    image.addEventListener('load',refresh)
    function pause(){cancelAnimationFrame(raf); clearTimeout(timer); raf=timer=0}
    function resume(){
      pause()
      if (disposed || document.hidden) return
      for (const p of people) if(p.next < performance.now()-240) p.next=performance.now()+580+Math.random()*2900
      raf=requestAnimationFrame(step)
    }
    function step(now){
      raf=timer=0
      if(disposed || document.hidden) return
      if (!image.isConnected) return dispose()
      let due=Infinity
      for(const p of people){
        if(now>=p.next+224){
          p.layer.style.display='none'
          p.next=now+(p.twice ? 90 : 2360+Math.random()*2180)
          p.twice=false
        }
        due=Math.min(due,p.next)
        if(now<p.next || !image.complete || !image.naturalWidth || !image.clientWidth) continue
        const entry=group ? null : window.StarCrusade?.PORTRAIT_BLINK_ATLAS[image.naturalWidth===540?'boudoir4.webp':'asset4.webp']
        if(!group && (!entry || !sheet.naturalWidth || entry[0]!==image.naturalWidth)) continue
        if(!p.box || p.box.entry!==entry)position(p,entry)
        if(!p.box)continue
        const {ctx,x,y,w,h}=p.box,delta=now-p.next
        if(group){
          ctx.clearRect(x,y,w,h)
          p.eyes.forEach((eye,i)=>paintEye(ctx,eye,beat(delta-4*i)))
        }else{
          ctx.clearRect(0,0,w,h)
          stamp(ctx,sheet,entry,beat(delta),0,0,w,h)
        }
        p.layer.style.display='block'
      }
      if(due-now>30)timer=setTimeout(resume,due-now-10)
      else raf=requestAnimationFrame(step)
    }
    function cue(id) {
      const p=people.find(it=>it.id===id)
      if(!p || p.next<=performance.now()+220) return
      p.next=performance.now()+116
      p.twice=Math.random()<.16
      resume()
    }
    function dispose(){
      disposed=true
      pause()
      image.removeEventListener('load',refresh)
      document.removeEventListener('visibilitychange',resume)
      observer.disconnect()
      people.forEach(p=>p.layer.remove())
    }
    document.addEventListener('visibilitychange',resume)
    resume()
    return {cue,dispose}
  }
  // Reference strip for local animation QA, using the exact in-game curves.
  function groupFrame(ctx,ms) {
    for(const {eyes} of cast)eyes.forEach((eye,i)=>paintEye(ctx,eye,beat(ms-4*i)))
  }
  window.StarBlink={mount,beat,frames,stamp,handDrawn,groupFrame}
})()
