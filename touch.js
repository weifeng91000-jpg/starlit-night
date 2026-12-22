// Project the six touch targets with the same xMidYMin slice transform as the artwork.
;(() => {
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(v, hi))
  function poseFor(id, key, board) {
    const pose = Gestures.poses[id + '-' + key]
    const dx=key==='gala' ? 459-board[0] : key==='field' ? -board[0] : 0
    if (!dx) return pose
    const shift = ([x, ...rest]) => [x + dx, ...rest]
    const wide = { ...pose }
    for (const k of ['head', 'neck', 'hair', 'body', 'lip', 'jewel', 'glint']) wide[k] = shift(pose[k])
    for (const k of ['eyes', 'zones']) wide[k] = pose[k].map(shift)
    wide.arm = pose.arm.map((v, i) => v + (i % 2 ? 0 : dx))
    if (pose.ears) wide.ears=pose.ears.map(shift)
    if (pose.extra) wide.extra=shift(pose.extra)
    return wide
  }
  function hit(pose, x, y) {
    let score = 1.52,
      zone = -1
    function check([a, b, w, h], i) {
      const d = ((x - a) / w) ** 2 + ((y - b) / h) ** 2
      if (d < score) {
        score = d
        zone = i
      }
    }
    pose.zones.forEach(check)
    pose.ears?.forEach((ear) => check(ear, 0))
    // The extra anchor is either a hair ornament / ear or a second hand.
    if (pose.extra) check([...pose.extra, 56, 61], pose.extra[1] < pose.head[1] ? 0 : 3)
    return zone
  }
  // Keep eye, lip and costume anchors fixed and move only the hint badges.
  // Work in viewport pixels so the art crop, the avatar rail and safe area agree.
  const rect = (x,y,w,h) => ({left:x-w/2, top:y-h/2, right:x+w/2, bottom:y+h/2})
  function overlap(a,b,gutter=3) {
    const dx = Math.min(a.right,b.right)-Math.max(a.left,b.left)+gutter
    const dy = Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)+gutter
    return dx > 0 && dy > 0 ? dx*dy : 0
  }
  function placeSpots(targets, area, blockers) {
    const occupied = [...blockers]
    const positions = []
    const within = (r) => r.left>=area.left && r.right<=area.right && r.top>=area.top && r.bottom<=area.bottom
    const rings = targets.map(t=>({
      ...t, x:clamp(t.x,area.left+17,area.right-17),y:clamp(t.y,area.top+17,area.bottom-17)
    }))
    // Work from the constrained edge toward the interior. Keep the marker itself
    // attached to the original hit ellipse even when its label changes direction.
    const ordered = rings.map((t,i)=>[i,Math.min(t.x-area.left,area.right-t.x,t.y-area.top,area.bottom-t.y)])
      .sort((a,b)=>a[1]-b[1])
    for(const [i] of ordered) {
      const {x,y,w,h} = rings[i]
      const sign = i===1||x>area.right-80 ? -1 : 1
      let best
      for(const shift of [0,10,18,26,38,52,66,80,100,118]) {
        const offsets = shift===0?[[0,0]]:[[0,-shift],[0,shift],[shift,0],[-shift,0],[shift,-shift],[-shift,-shift],[shift,shift],[-shift,shift]]
        for(const [du,dv] of offsets) {
          const cx=x+du, cy=y+dv, dot=rect(cx,cy,31,31)
          if(!within(dot)) continue
          const collision=occupied.reduce((n,b)=>n+overlap(dot,b),0)
          for(const [ox,oy,extra] of [[sign*(17+w/2),0,0],[-sign*(17+w/2),0,5],[0,-17-h/2,11],[0,17+h/2,13]]) {
            const tag=rect(cx+ox,cy+oy,w,h)
            if(!within(tag))continue
            const safety=occupied.reduce((n,b)=>n+overlap(tag,b),collision)
            const reserve=rings.reduce((n,r,j)=>i===j||positions[j]?n:n+overlap(tag,rect(r.x,r.y,29,29))*.8+overlap(dot,rect(r.x,r.y,29,29)),0)
            const cost=Math.hypot(du,dv)+extra+100*safety+reserve*.22
            if(!best||cost<best.cost)best={x:cx,y:cy,ox,oy,tag,dot,cost}
          }
        }
        if(best && best.cost<=shift+8)break
      }
      if(!best) best = {x,y,ox:0,oy:-30,tag:rect(x,y-30,w,h),dot:rect(x,y,30,30)}
      positions[i]=best
      occupied.push(best.dot,best.tag)
    }
    return positions
  }
  const mark =
    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.55" aria-hidden="true"><path d="M10 12V6a1.65 1.65 0 1 0-3.3 0v8.3l-1.8-1.8c-1.65-1.5-3.3.4-2.2 2l4.8 6a3.6 3.6 0 0 0 3 1.35h6.1c1.9 0 3.4-1.8 3.5-4l.25-5.4c.03-1.9-2.95-2.1-3.38-.65v-1.4c-.2-1.9-3.05-1.76-3.38-.38v-.85c-.16-1.96-3.4-1.96-3.59.12M3.2 7.2a5.22 5.22 0 1 1 10.25-1.6M16.2 3.4h4.7M18.55 1v4.8"/></svg>'
  let pinned = false
  function mount(root, { asset, id, key, name, sfx, scope, otherwise, onReact }) {
    const home = scope === 'home',
      story = scope === 'read',
      art = scope === 'art'
    const parent = root.querySelector(art ? '.live-enlarge' : story ? '.partnerArt' : '.stage-print')
    const board = parent.querySelector('.look-art').getAttribute('viewBox').split(' ').map(Number)
    if (art) {
      parent.style.setProperty('--ratio', board[2] / board[3])
      root.classList.toggle('art-landscape', board[2] > board[3])
    }
    const pose = poseFor(id, key, board)
    const modal = document.querySelector('#panel')
    const rig = PortraitRig.mount(parent, { asset, id, key, board, pose, active: () => art || !modal.open })
    const plane = document.createElement('div')
    plane.className = 'touch-plane'
    plane.innerHTML = pose.focus
      .map(
        (label, i) =>
          `<button class="touch-spot" aria-label="触碰${name}的${label}" data-zone="${i}"><i></i><b>${label}</b></button>`,
      )
      .join('')
    const stage = home || scope === 'tryst'
    plane.classList.toggle('hint-map',stage)
    const side = root.querySelector(home ? '.port-side' : '.tryst-side')
    if (stage) parent.parentNode.querySelector('.velour-haze').after(plane)
    else parent.append(plane)
    const spots = [...plane.children]
    const hint = document.createElement('button')
    hint.className = 'touch-tip'
    hint.innerHTML = mark + '<span>互动提示</span>'
    hint.title = '显示或隐藏触碰位置'
    hint.setAttribute('aria-label', '互动提示')
    root.classList.add('interactive')
    if (!art && !story) root.append(hint)
    const reply = document.createElement('div')
    reply.className = 'touch-quote'
    reply.setAttribute('role', 'status')
    if (art || story) root.append(reply)
    if (art) {
      reply.textContent = '轻触画中人，或选择下方位置'
      const bar = document.createElement('div')
      bar.className = 'touch-menu'
      bar.innerHTML = pose.focus.map((text, i) => `<button data-zone="${i}">${text}</button>`).join('')
      root.append(bar)
      bar.onclick = (e) => {
        const btn = e.target.closest('[data-zone]')
        if (btn) react(+btn.dataset.zone)
      }
    }
    let px = 0,
      py = 0,
      scale = 1,
      left = 0,
      reset,
      preview,
      burst,
      fade
    const times = pose.zones.map(() => 0)
    function layout() {
      const mobile = matchMedia('(max-width:610px),(max-aspect-ratio:.83)').matches
      if (stage) {
        const bounds = root.getBoundingClientRect()
        const sidebar = side.getBoundingClientRect()
        const bottom = home ? root.querySelector('.port-foot').clientHeight : 0
        root.style.setProperty('--stage-height', Math.max(100, mobile ? sidebar.top - bounds.top + 12 : bounds.height - bottom)+'px')
        const artRect = parent.getBoundingClientRect()
        plane.style.cssText = 'top:'+(artRect.top-bounds.top)+'px;left:'+(artRect.left-bounds.left)+'px;width:'+artRect.width+'px;height:'+artRect.height+'px;transform:none'
      }
      px = plane.clientWidth
      py = plane.clientHeight
      scale = Math.max(px / board[2], py / board[3])
      left = (px - board[2] * scale) * 0.5
      // Place the cheek marker relative to the cheek's hit ellipse. The size of
      // the hair and crown varies independently and can put it on the shoulder.
      const targets=pose.zones.map(([x,y,w,h],i)=>({
        x:left+(x-(i===1?w*.70:0))*scale,
        y:(y+(i===1?h*.24:0))*scale
      }))
      if(!stage){
        const topBar = story && (root.querySelector('.ah-top') || document.querySelector('#bar .toolbar'))
        const safeTop = topBar ? Math.max(22, (topBar.getBoundingClientRect?.().bottom || 0) - (parent.getBoundingClientRect?.().top || 0) + 18) : 0
        targets.forEach(({x,y},i)=>{
          const spot=spots[i], ty=story?Math.max(safeTop,y):y
          spot.style.left=x+'px'
          spot.style.top=ty+'px'
          spot.classList.toggle('flip',i===1 || x>px*.6)
          spot.hidden=y>py||x<0||x>px
        })
        return
      }
      const box=plane.getBoundingClientRect(),bounds=root.getBoundingClientRect(),sidebar=side.getBoundingClientRect()
      const area={
        left:Math.max(box.left,bounds.left)+4,
        right:Math.min(box.right,mobile?bounds.right:sidebar.left)-4,
        top:Math.max(box.top,bounds.top)+4,
        bottom:Math.min(box.bottom,mobile?sidebar.top:home?root.querySelector('.port-foot').getBoundingClientRect().top:bounds.bottom)-6,
      }
      const blocks = [...root.querySelectorAll('.port-person,.port-zoom,.touch-tip,.az-bio .port-job,.az-bio .az-name,.az-bio .port-line,.port-head .port-logo,.port-head .port-tools'),
        ...document.querySelectorAll('#bar .toolgroup,#bar .port-tools,#bar .port-logo')]
        .map(el=>el.getBoundingClientRect()).filter(b=>b.height&&b.width)
      const rail = home ? root.querySelector('.port-choices')?.getBoundingClientRect() : null
      // Protect expressions when showing a hint near the cheek or ear.
      for (const [x,y,w] of [...pose.eyes,pose.lip])
        blocks.push(rect(box.left+left+x*scale, box.top+y*scale, 2*w*scale, Math.max(11,w*scale)))
      plane.classList.add('measure-spots')
      const projected=targets.map(({x,y},i)=>{
        const lab=spots[i].querySelector('b')
        const sy=box.top+y
        const besideRail=rail && sy>rail.top-20 && sy<rail.bottom+20
        const sx=besideRail?Math.max(rail.right+25,box.left+x):box.left+x
        return {x:sx,y:sy,w:lab.offsetWidth,h:lab.offsetHeight}
      })
      plane.classList.remove('measure-spots')
      const positioned=placeSpots(projected,area,blocks)
      positioned.forEach(({x,y,ox,oy},i)=>{
        const spot=spots[i]
        spot.style.left=(x-box.left)+'px'
        spot.style.top=(y-box.top)+'px'
        spot.style.setProperty('--lx',ox+'px')
        spot.style.setProperty('--ly',oy+'px')
      })
    }
    const observer = new ResizeObserver(layout)
    observer.observe(parent)
    if(stage)observer.observe(root)
    if (side) observer.observe(side)
    layout()
    function toggle() {
      hint.setAttribute('aria-pressed', String(pinned))
      plane.classList.toggle('show-spots', pinned && stage)
      plane.classList.remove('peek')
    }
    hint.onclick = () => {
      pinned = !pinned
      toggle()
    }
    toggle()
    if (!pinned && home) {
      plane.classList.add('peek')
      preview = setTimeout(() => plane.classList.remove('peek'), 2200)
    }
    function coords(e) {
      const r = plane.getBoundingClientRect()
      return [(e.clientX - r.left - left) / scale, (e.clientY - r.top) / scale]
    }
    plane.onpointermove = (e) => {
      if (e.pointerType === 'touch') return
      const [x, y] = coords(e),
        [a, b, w, h] = pose.head
      rig.point(clamp((x - a) / w, -1, 1), clamp((y - b) / h, -1, 1))
      const idx = hit(pose, x, y)
      plane.style.cursor = idx < 0 && !otherwise ? 'default' : 'pointer'
      spots.forEach((spot, i) => spot.classList.toggle('near', idx === i))
    }
    plane.onpointerleave = () => spots.forEach((b) => b.classList.remove('near'))
    const voice = root.querySelector('.tryst-voice p'),
      initial = voice?.textContent
    function react(i) {
      const lines = Gestures.reply(id, key, i)
      const n = times[i]++
      const plan = globalThis.StarportRules?.('wardrobe.react', {look:key, zone:i, turn:n})
      const action = lines[0], text = lines[plan?.line ?? (1 + n % (lines.length - 1))]
      onReact?.()
      if (plan) rig.speak(i, text, n, plan)
      else rig.speak(i, text, n)
      clearTimeout(fade)
      plane.classList.add('performing')
      fade = setTimeout(() => plane.classList.remove('performing'), 2320)
      sfx(plan?.sound ?? (i === 0 || i === 5 ? 'magic' : 'page'))
      window.StarCrusade?.playLobbyVoice?.(window.G?.audioState?.() || null, asset, id, i)
      clearTimeout(reset)
      burst?.remove()
      plane.classList.remove('peek')
      // Never cover the expression with an action label or a simulated tap.
      if (stage) {
        burst = document.createElement('small')
        burst.className = 'touch-caption'
        burst.textContent = action
        root.querySelector(home ? '.port-job' : '.tryst-voice h2').append(burst)
      }
      if (home) root.querySelector('.port-line span').textContent = '「' + text + '」'
      else if (voice) voice.textContent = text
      else {
        reply.textContent = '「' + text + '」'
        reply.classList.add('spoken')
      }
      reset = setTimeout(() => {
        if (voice) voice.textContent = initial
        if (story) reply.classList.remove('spoken')
        burst?.remove()
      }, 4400)
    }
    plane.onclick = (e) => {
      const coordsXY = coords(e),
        spot = e.target.closest('[data-zone]')
      const i = spot ? Number(spot.dataset.zone) : globalThis.StarportRules?.('wardrobe.hit', {
        x:coordsXY[0], y:coordsXY[1], zones:pose.zones, ears:pose.ears, extra:pose.extra, headY:pose.head[1],
      }) ?? hit(pose, ...coordsXY)
      if (i >= 0) react(i)
      else otherwise?.()
    }
    return {
      say(text) {
        burst?.remove()
        if (story) {
          reply.classList.remove('spoken')
        }
        rig.speak(-1, text)
      },
      dispose() {
        clearTimeout(preview)
        clearTimeout(reset)
        clearTimeout(fade)
        observer.disconnect()
        rig.dispose()
        plane.remove()
        hint.remove()
        reply.remove()
        root.classList.remove('interactive')
      },
    }
  }
  window.Companion = { mount, hit, poseFor, placeSpots }
})()
