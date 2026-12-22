import * as T from 'three'
import { armament } from './arms.js'

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v))
const presets = [
  [], [.406, 2.26, '弓梢'], [.618, 3.38, '潮珠'], [.585, 3.24, '枪刃'],
  [.59, 3.14, '龙首'], [.05, 1.68, '莲心'], [.528, 3.18, '月轮'], [.153, 1.63, '刃纹'], [.12, 2.08, '剑格'],
]
function stringBetween(ends) {
  const [a, b] = ends.map(p => new T.Vector3(...p))
  const line = new T.Mesh(new T.CylinderGeometry(.0019, .0019, a.distanceTo(b), 8), new T.MeshBasicMaterial({ color: 0xffe2eb }))
  line.position.copy(a).lerp(b,.5)
  line.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),b.sub(a).normalize())
  return line
}
// Fit the actual mesh at every yaw. A front-facing sword can be narrower than
// its pommel is deep. A flat 2D bounding rectangle cuts it off at half rotation.
export function measure(geometry, aspect, id) {
  const pos = geometry.attributes.position, box = geometry.boundingBox
  const center = box.getCenter(new T.Vector3())
  const tilt = id === 5 ? 0 : -clamp(.76 + Math.atan(aspect-1)*.45, .18, 1.2)
  const sx = Math.abs(Math.sin(tilt)), cx = Math.abs(Math.cos(tilt))
  let extent = 0
  for (let i = 0; i < pos.count; i++) {
    const r = Math.hypot(pos.getX(i) - center.x, pos.getZ(i) - center.z)
    const dy = Math.abs(pos.getY(i)-center.y)
    extent = Math.max(extent, r*sx+dy*cx, (r*cx+dy*sx)/aspect)
  }
  return { center, tilt, span: extent * 2.21 }
}
export function showcase(root, id, graphics) {
  let live = true, arm, line, renderer, observer, frame
  const box = root.querySelector('.fc-arm')
  const shelf = document.createElement('div')
  shelf.className = 'fc-orbit'
  const group = new T.Group(), scene = new T.Scene(), camera = new T.OrthographicCamera(-1,1,1,-1,.02,12)
  const abort = new AbortController(), fingers = new Map()
  const listen = (node, type, cb, opts = {}) => node.addEventListener(type, cb, { ...opts, signal: abort.signal })
  const [accent, zoom, title] = presets[id]
  let fit, canvas, h, aspect, last, priorDistance = 0
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  let animate = !reduced, timer = 0
  let yaw = 0, pitch = 0, scale = 1, focus = 0
  let destYaw = 0, destPitch = 0, destScale = 1, destFocus = 0
  const move = (v, dest, k) => Math.abs(dest-v) < .00012 ? dest : v + (dest-v) * k
  function update() {
    if (!live || !fit) return
    const span = fit.span / scale
    camera.left = -span * aspect * .5
    camera.right = -camera.left
    camera.top = span * .5
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    group.rotation.set(pitch, yaw, fit.tilt, 'ZXY')
    const p = arm.node.position
    p.set(-fit.center.x, -fit.center.y-focus, -fit.center.z)
    renderer.render(scene, camera)
  }
  function schedule() {
    if (!frame && live && !document.hidden) frame = requestAnimationFrame(draw)
  }
  function draw(t) {
    frame = 0
    if (!live || document.hidden || !root.isConnected || canvas.parentNode !== box) return
    const delta = Math.min(.06, Math.max(0, (t - (last ?? t)) / 1000))
    last = t
    const k = reduced ? 1 : 1 - Math.exp(-delta * 14)
    if (animate) {
      timer += delta
      destYaw = Math.sin(timer * .66) * .61
      destPitch = .075 * Math.sin(timer * 1.26)
    }
    yaw = move(yaw, destYaw, k)
    pitch = move(pitch, destPitch, k)
    scale = move(scale, destScale, k)
    focus = move(focus, destFocus, k)
    update()
    if (animate || yaw !== destYaw || pitch !== destPitch || scale !== destScale || focus !== destFocus) schedule()
  }
  function resize() {
    const w = Math.max(1,box.clientWidth)
    h = Math.max(1,box.clientHeight)
    aspect = w/h
    fit = measure(arm.node.geometry,aspect,id)
    renderer.setPixelRatio(Math.min(2.5,window.devicePixelRatio||1,Math.sqrt(2300000/w/h)))
    renderer.setSize(w,h,false)
    update()
  }
  const distance = () => {
    const [a, b] = fingers.values()
    return Math.max(1,Math.hypot(a.x - b.x, a.y - b.y))
  }
  const setMove = value => {
    animate = value
    const label = shelf.querySelector('[data-part="motion"]')
    label.textContent = animate ? '暂停' : '轻转'
    label.setAttribute('aria-pressed',String(animate))
    if (!animate) { destYaw = yaw; destPitch = pitch }
    schedule()
  }
  function select(code) {
    if (code === 'motion') return setMove(!animate)
    const detail = code === 'head', grip = code === 'grip'
    destScale = detail ? zoom : grip ? id === 7 ? 2.24 : 3.9 : 1
    destFocus = (detail ? accent : grip ? 0 : fit.center.y) - fit.center.y
    destYaw = Math.round(yaw/(Math.PI*2))*Math.PI*2
    destPitch = 0
    for (const b of shelf.querySelectorAll('[data-part]:not([data-part="motion"])'))
      b.setAttribute('aria-pressed',String(b.dataset.part===code))
    schedule()
  }
  function bind() {
    const button = (part,caption) => `<button data-part="${part}" aria-pressed="false">${caption}</button>`
    shelf.innerHTML = `<div class="fc-angles" role="group" aria-label="兵装镜头">${button('wide','全貌')+button('head',title)+(id===5?'':button('grip','握柄'))+button('motion','轻转')}</div>
      <small>拖动旋转 · 滚轮或双指缩放 · 双击复位</small>`
    const halt = () => { if(animate) setMove(false) }
    listen(shelf, 'click', e => {
      const b = e.target.closest('button[data-part]')
      if (b) select(b.dataset.part)
    })
    listen(box, 'pointerdown', e => {
      if (e.button || fingers.size >= 2) return
      halt()
      box.setPointerCapture(e.pointerId)
      fingers.set(e.pointerId,{x:e.clientX,y:e.clientY})
      if (fingers.size===2) priorDistance = distance()
    })
    const end = e => fingers.delete(e.pointerId)
    for (const event of ['pointercancel','pointerup','lostpointercapture']) listen(box,event,end)
    listen(box,'pointermove',e=>{
      const p = fingers.get(e.pointerId)
      if (!p) return
      const dx = e.clientX-p.x, dy = e.clientY-p.y
      p.x=e.clientX; p.y=e.clientY
      if (fingers.size===2) {
        const next=distance()
        destScale=clamp(destScale*clamp(next/priorDistance,.66,1.5),.76,5)
        priorDistance=next
      } else {
        destYaw += dx * 5.2/h
        destPitch = clamp(destPitch + dy * 3.8/h, -1.55,1.55)
      }
      schedule()
    })
    listen(box,'dblclick',()=>select('wide'))
    listen(box,'wheel',e=>{
      e.preventDefault()
      destScale = clamp(destScale*Math.exp(-clamp(e.deltaY*.0018,-.35,.35)),.76,5)
      schedule()
    },{passive:false})
    listen(box,'keydown',e=>{
      if (e.key==='Home') select('wide')
      else if (e.key==='+' || e.key==='=') destScale=Math.min(5,destScale*1.2)
      else if (e.key==='-') destScale=Math.max(.76,destScale/1.2)
      else if (e.key.startsWith('Arrow')) {
        halt()
        destYaw += e.key==='ArrowRight'?.22:e.key==='ArrowLeft'?-.22:0
        destPitch=clamp(destPitch+(e.key==='ArrowUp'?-.15:e.key==='ArrowDown'?.15:0),-1.55,1.55)
      } else return
      e.preventDefault()
      schedule()
    })
    listen(document,'visibilitychange',schedule)
    listen(canvas,'webglcontextlost',()=>dispose())
    setMove(animate)
    select('wide')
  }
  function dispose() {
    if (!live) return
    live = false
    abort.abort()
    cancelAnimationFrame(frame)
    observer?.disconnect()
    shelf.remove()
    if (canvas?.parentNode === box) {
      canvas.remove()
      renderer.setPixelRatio(1)
      renderer.setSize(1,1,false)
    }
    box.classList.remove('has-steel')
    box.removeAttribute('role')
    box.removeAttribute('tabindex')
    box.removeAttribute('aria-label')
    if(line){line.geometry.dispose();line.material.dispose()}
    arm?.dispose()
    renderer?.renderLists.dispose()
  }
  armament(id).then(item => {
    if (!live || !root.isConnected) return item.dispose()
    arm=item
    renderer=graphics()
    camera.position.set(0,0,4)
    group.add(arm.node)
    if(item.string) {
      line=stringBetween(item.string)
      arm.node.add(line)
    }
    scene.add(group)
    canvas=renderer.domElement
    canvas.setAttribute('aria-hidden','true')
    box.appendChild(canvas)
    box.insertAdjacentElement('afterend',shelf)
    resize()
    bind()
    box.tabIndex = 0
    box.setAttribute('role','group')
    box.setAttribute('aria-label',item.node.userData.label+'的三维模型，方向键旋转，加减键缩放，Home 复位')
    box.classList.add('has-steel')
    observer = new ResizeObserver(resize)
    observer.observe(box)
  }).catch(error=>{
    if (live) { if (!error?.noWebGL) console.warn('图鉴使用兵装插画',error); dispose() }
  })
  return {dispose}
}

