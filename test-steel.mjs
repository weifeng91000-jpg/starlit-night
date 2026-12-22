// node test-steel.mjs — use only the game's own Three and esbuild dependencies.
// Keep the real buffers, projection matrices, event handlers and request timing.
// A memory canvas records render calls, so this needs neither a GPU nor a browser.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { transformSync } from 'esbuild'
import * as T from 'three'
import { runInNewContext } from 'node:vm'
const ids = [1, 2, 3, 4, 5, 6, 7, 8]
const labels = ['星月长弓', '潮汐法杖', '长柄刃枪', '龙首权杖', '红莲火印', '月轮法杖', '翡翠匕首', '双手大剑']
const lengths = [1.4, 1.8, 1.9, 1.8, 0.654, 1.81, 0.558, 1.408]
const aspects = [0.34, 0.45, 0.5625, 0.66, 0.75, 0.82, 1, 1.25, 1.5, 1.77, 2, 2.2, 2.5, 3.6]
const read = (path) => readFileSync(new URL(path, import.meta.url))
const assets = Object.fromEntries(ids.map((i) => ['steel' + i + '.bin', read('assets/steel' + i + '.bin')]))
const media = Object.fromEntries(
  Object.entries(assets).map(([name, data]) => [name, URL.createObjectURL(new Blob([data]))])
)
const window = { media, devicePixelRatio: 3 }
const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-6, actual + ' ≠ ' + expected)
const warnings = []
function load(filename, env = {}, extra = {}) {
  const module = {}
  const { code } = transformSync(read(filename), { format: 'cjs', target: 'es2022', sourcefile: filename })
  runInNewContext(
    code,
    {
      module,
      require: (name) => (name === 'three' ? T : extra[name]),
      window,
      console: { warn: (...msg) => warnings.push(msg) },
      ...env,
    },
    { filename }
  )
  return module.exports
}
let request = (url) => {
  assert.ok(Object.values(media).includes(url), 'Unexpected network request ' + url)
  return fetch(url)
}
const pack = load('stage/packs.js', {
  fetch: (url) => request(url),
  Response,
  TextDecoder,
  DecompressionStream,
})
const { armament } = load('stage/arms.js', {
  Int16Array,
  Int8Array,
  Uint8Array,
  Uint16Array,
  Uint32Array,
  Float32Array,
}, { './packs.js': pack })
function watch(mesh) {
  const counts = [0, 0]
  ;[mesh.geometry, mesh.material].forEach((item, i) => item.addEventListener('dispose', () => counts[i]++))
  return (n) => assert.deepEqual(counts, [n, n], mesh.name + ' geometry and material disposals')
}
function inspect(item, id) {
  const { node, string } = item
  assert.ok(node.isMesh && node.material.isShaderMaterial && !node.children.length)
  assert.equal(node.name, 'steel' + id)
  assert.equal(node.userData.label, labels[id - 1])
  const g = node.geometry,
    { position, normal, pigment, finish } = g.attributes
  const size = g.boundingBox.getSize(new T.Vector3())
  assert.ok(Math.abs(size.y - lengths[id - 1]) < 0.004 && size.z > 0.06)
  assert.ok(g.index.array.every((i) => i < position.count))
  assert.ok(position.array.every(Number.isFinite))
  for (const attr of [normal, pigment, finish]) {
    assert.equal(attr.count, position.count)
    assert.ok(attr.normalized)
  }
  const v = new T.Vector3(),
    colors = new Set()
  for (let i = 0; i < position.count; i++) {
    assert.ok(Math.abs(v.fromBufferAttribute(normal, i).length() - 1) < 0.011)
    colors.add(pigment.array[i * 3] * 65536 + pigment.array[i * 3 + 1] * 256 + pigment.array[i * 3 + 2])
    if (id === 1 && Math.abs(position.getY(i)) < 0.06) assert.ok(position.getX(i) > -0.044, '弓身不应带静态弦')
  }
  assert.ok(colors.size >= 8)
  const ray = (x, y) =>
    new T.Raycaster(new T.Vector3(x, y, 1), new T.Vector3(0, 0, -1)).intersectObject(node).map((p) => p.point.z)
  const grip = ray(0, 0)
  assert.ok(grip[0] > 0.009 && grip.at(-1) < -0.009, '握柄未经过原点')
  if (id === 1) {
    assert.equal(string.length, 2)
    for (const [x, y, z] of string) {
      const hits = ray(x, y)
      assert.ok(x < 0 && hits[0] > z && hits.at(-1) < z, '弦端脱离弓梢')
    }
  } else assert.equal(string, undefined)
  if (id === 2) assert.ok(ray(0, 0.64)[0] > 0.056, '潮珠中心')
  if (id === 3) assert.ok(ray(0, 0.78)[0] > 0.008, '枪刃发光点')
}
async function loaderChecks() {
  for (const id of [0, 9, 1.2, 'x']) await assert.rejects(armament(id), /未知兵装/)
  const blobFetch = request,
    calls = []
  request = (url) => {
    calls.push(url)
    return blobFetch(url)
  }
  const [bow, ...items] = await Promise.all([1, ...ids].map(armament))
  assert.equal(calls.length, 8)
  assert.equal(new Set(calls).size, 8)
  assert.notEqual(items[0].node.material, bow.node.material)
  bow.node.geometry.attributes.position.array[0] = 42
  bow.string[0][0] = 42
  assert.ok(items[0].node.geometry.attributes.position.array[0] < 2 && items[0].string[0][0] < 0)
  bow.dispose()
  for (const id of ids) {
    const item = items[id - 1]
    inspect(item, id)
    const check = watch(item.node)
    new T.Group().add(item.node)
    item.dispose()
    item.dispose()
    check(1)
    assert.equal(item.node.parent, null)
  }
  window.media = undefined
  let attempt = 0
  request = async (path) => {
    assert.equal(path, 'assets/steel1.bin')
    attempt++
    return attempt === 1
      ? new Response(null, { status: 404 })
      : new Response(assets[attempt === 2 ? 'steel2.bin' : 'steel1.bin'])
  }
  await assert.rejects(armament(1), /加载失败/)
  await assert.rejects(armament(1), /数据不匹配/)
  ;(await armament('1')).dispose()
  assert.equal(attempt, 3)
  request = blobFetch
  window.media = media
}

// A deliberately small DOM that retains listeners until the real AbortController
// fires. Dispatching on stale controls must never render another frame.
class Element {
  children = []
  attributes = {}
  classes = new Set()
  classList = {
    add: (k) => this.classes.add(k),
    remove: (k) => this.classes.delete(k),
    contains: (k) => this.classes.has(k),
  }
  events = new Map()
  buttons = []
  parentNode = null
  isConnected = true
  appendChild(node) {
    node.remove()
    this.children.push(node)
    node.parentNode = this
  }
  insertAdjacentElement(where, node) {
    assert.equal(where, 'afterend')
    this.parentNode.appendChild(node)
  }
  remove() {
    if (this.parentNode) this.parentNode.children.splice(this.parentNode.children.indexOf(this), 1)
    this.parentNode = null
  }
  set tabIndex(n) {
    this.setAttribute('tabindex', n)
  }
  setAttribute(k, v) {
    this.attributes[k] = String(v)
  }
  removeAttribute(k) {
    delete this.attributes[k]
  }
  setPointerCapture(id) {
    this.captured = id
  }
  set innerHTML(text) {
    this.buttons = [...text.matchAll(/<button data-part="(\w+)"[^>]*>([^<]+)<\/button>/g)].map(
      ([, part, textContent]) => {
        const button = new Element()
        return Object.assign(button, {
          dataset: { part },
          textContent,
          closest: (s) => (s === 'button[data-part]' ? button : null),
        })
      }
    )
  }
  querySelector(s) {
    if (s === '.fc-arm') return this.children[0]
    return this.buttons.find((b) => s === '[data-part="' + b.dataset.part + '"]')
  }
  querySelectorAll(s) {
    assert.equal(s, '[data-part]:not([data-part="motion"])')
    return this.buttons.filter((b) => b.dataset.part !== 'motion')
  }
  addEventListener(type, cb, { signal }) {
    if (!this.events.has(type)) this.events.set(type, new Set())
    const callbacks = this.events.get(type)
    callbacks.add(cb)
    signal.addEventListener('abort', () => callbacks.delete(cb), { once: true })
  }
  emit(type, data = {}) {
    let prevented = false
    for (const cb of this.events.get(type) || [])
      cb({
        target: this,
        preventDefault: () => {
          prevented = true
        },
        ...data,
      })
    return prevented
  }
}
const document = Object.assign(new Element(), { hidden: false, createElement: () => new Element() })
const frames = new Map(),
  observers = new Map(),
  disposal = new WeakMap()
let time = 0,
  serial = 0,
  reduced = true,
  pending
function tick(n = 1) {
  while (n-- > 0) {
    time += 1000 / 60
    const batch = [...frames.values()]
    frames.clear()
    for (const cb of batch) cb(time)
  }
}
class ResizeObserver {
  constructor(cb) {
    this.cb = cb
  }
  observe(node) {
    this.node = node
    observers.set(node, this.cb)
  }
  disconnect() {
    observers.delete(this.node)
  }
}
const { showcase, measure } = load(
  'stage/showcase.js',
  {
    AbortController,
    document,
    ResizeObserver,
    matchMedia: () => ({ matches: reduced }),
    requestAnimationFrame: (cb) => {
      frames.set(++serial, cb)
      return serial
    },
    cancelAnimationFrame: (id) => frames.delete(id),
  },
  {
    // Observe the real promise before the showcase has an opportunity to dispose it.
    './arms.js': {
      armament(id) {
        pending = armament(id).then((item) => {
          disposal.set(item, watch(item.node))
          return item
        })
        return pending
      },
    },
  }
)
function room() {
  const root = new Element(),
    box = new Element(),
    canvas = new Element()
  root.appendChild(box)
  Object.assign(box, { clientWidth: 490, clientHeight: 420 })
  const view = {
    root,
    box,
    canvas,
    draws: 0,
    gets: 0,
    clears: 0,
    open(id) {
      const handle = showcase(root, id, () => {
        view.gets++
        return renderer
      })
      return { ...handle, loaded: pending }
    },
    resize(w, h) {
      Object.assign(box, { clientWidth: w, clientHeight: h })
      observers.get(box)()
      assert.deepEqual(view.size, [w, h, false])
      assert.ok(view.dpr > 0 && view.dpr <= 2.5 && w * h * view.dpr ** 2 <= 2300001)
    },
    get shelf() {
      return root.children[1]
    },
    button(part) {
      return view.shelf.querySelector('[data-part="' + part + '"]')
    },
    click(part) {
      const target = view.button(part)
      assert.ok(target, part)
      view.shelf.emit('click', { target })
      tick()
      return target.attributes['aria-pressed']
    },
    get span() {
      return view.camera.top - view.camera.bottom
    },
  }
  const renderer = {
    domElement: canvas,
    renderLists: { dispose: () => view.clears++ },
    setPixelRatio: (r) => (view.dpr = r),
    setSize: (...size) => (view.size = size),
    render(scene, camera) {
      scene.updateMatrixWorld()
      camera.updateMatrixWorld()
      view.group = scene.children[0]
      view.camera = camera
      view.draws++
      assert.ok(camera.projectionMatrix.elements.every(Number.isFinite))
      scene.traverse((o) => assert.ok(o.matrixWorld.elements.every(Number.isFinite)))
    },
  }
  return view
}
function clean(view) {
  assert.ok(!view.box.classList.contains('has-steel'))
  assert.deepEqual(view.box.attributes, {})
  assert.equal(view.root.children.length, 1)
  assert.equal(view.canvas.parentNode, null)
  assert.equal(observers.size, 0)
  assert.equal(frames.size, 0)
  for (const node of [document, view.box, view.canvas])
    for (const callbacks of node.events.values()) assert.equal(callbacks.size, 0)
}

// In ZXY order, as pitch changes the absolute projection of the local Y axis
// ranges from zero to k. At each value u, rotating the vertex through every
// yaw gives dy*u+r*sqrt(1-u*u). The maximum occurs at min(k,dy/hypot(dy,r)).
function extent(r, dy, k) {
  const u = Math.min(k, dy / Math.max(1e-12, Math.sqrt(r * r + dy * dy)))
  return dy * u + r * Math.sqrt(1 - u * u)
}
let peak = 0
function fullFrame(view, id) {
  const { group, camera, box } = view,
    node = group.children[0]
  const aspect = box.clientWidth / box.clientHeight
  const fit = measure(node.geometry, aspect, id)
  assert.equal(group.rotation.order, 'ZXY')
  near(group.rotation.z, fit.tilt)
  near(node.position.clone().add(fit.center).length(), 0)
  near(camera.top, fit.span * 0.5)
  near(camera.right, camera.top * aspect)
  near(camera.left, -camera.right)
  near(camera.bottom, -camera.top)
  near(camera.zoom, 1)
  near(camera.quaternion.w, 1)
  near(group.position.length(), 0)
  near(Math.hypot(camera.position.x, camera.position.y), 0)
  near(group.scale.distanceTo(new T.Vector3(1, 1, 1)), 0)
  let w = 0,
    h = 0,
    depth = 0
  const sx = Math.abs(Math.sin(fit.tilt)),
    cx = Math.abs(Math.cos(fit.tilt))
  const p = new T.Vector3(),
    inverse = group.matrixWorld.clone().invert()
  // Include the actual string cylinder and its transform, not just the bow.
  node.traverse((mesh) => {
    const pos = mesh.geometry.attributes.position
    const model = inverse.clone().multiply(mesh.matrixWorld)
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i).applyMatrix4(model)
      const r = Math.sqrt(p.x * p.x + p.z * p.z),
        dy = Math.abs(p.y)
      w = Math.max(w, extent(r, dy, sx))
      h = Math.max(h, extent(r, dy, cx))
      depth = Math.max(depth, p.length())
    }
  })
  const fraction = Math.max(w / camera.right, h / camera.top)
  assert.ok(fraction < 1 && fraction > 0.55, node.name + ' 全貌占幅 ' + fraction + '，画幅比 ' + aspect)
  assert.ok(camera.position.z - depth > camera.near && camera.position.z + depth < camera.far)
  peak = Math.max(peak, fraction)
}
async function firstOpen(id) {
  const v = room(),
    handle = v.open(id)
  const item = await handle.loaded
  await Promise.resolve()
  assert.deepEqual(warnings, [], '首开失败，检查 fit.center 是否已经计算')
  const { box, canvas, group, shelf } = v
  assert.ok(v.draws > 0 && box.classList.contains('has-steel'))
  assert.equal(canvas.parentNode, box)
  assert.equal(box.attributes.role, 'group')
  assert.equal(box.attributes.tabindex, '0')
  assert.ok(box.attributes['aria-label'].includes(labels[id - 1]))
  assert.equal(group.children[0], item.node)
  assert.equal(item.node.children.length, id === 1 ? 1 : 0)
  const lineCheck = id === 1 ? watch(item.node.children[0]) : null
  assert.equal(v.button('wide').attributes['aria-pressed'], 'true')
  assert.equal(v.button('motion').attributes['aria-pressed'], 'false')
  tick()
  assert.equal(frames.size, 0, '舒缓模式默认不转')
  for (const aspect of aspects) {
    v.resize(Math.round(aspect * 400), 400)
    fullFrame(v, id)
  }
  v.resize(1800, 1500)
  const wide = v.span,
    original = item.node.position.clone()
  assert.equal(v.click('head'), 'true')
  assert.ok(v.span < wide * 0.8 && Math.abs(item.node.position.y - original.y) > 0.01)
  // The sword guard sits below the centre of its blade. Check each selected
  // ornament in projected space, independently of the configured magnification.
  const featureY = [0.406, 0.64, 0.585, 0.59, 0, 0.528, 0.153, 0.12][id - 1]
  const feature = new T.Vector3(0, featureY, 0).applyMatrix4(item.node.matrixWorld).project(v.camera)
  assert.ok(Math.hypot(feature.x, feature.y) < 0.35 && Math.abs(feature.z) < 1, '细节离开镜头中心 ' + id)
  assert.equal(v.button('wide').attributes['aria-pressed'], 'false')
  if (id === 5) assert.equal(v.button('grip'), undefined)
  else {
    assert.equal(v.click('grip'), 'true')
    near(item.node.position.y, 0)
    assert.ok(v.span < wide * 0.5)
    assert.equal(v.button('head').attributes['aria-pressed'], 'false')
  }
  assert.equal(v.click('wide'), 'true')
  near(v.span, wide)
  near(item.node.position.distanceTo(original), 0)
  assert.equal(v.click('motion'), 'true')
  tick(15)
  assert.ok(Math.abs(group.rotation.y) > 0.02)
  assert.equal(v.click('motion'), 'false')
  assert.equal(frames.size, 0)
  const pointer = (type, pointerId, clientX, clientY) => box.emit(type, { pointerId, clientX, clientY, button: 0 })
  const initial = group.rotation.y
  pointer('pointerdown', 1, 10, 25)
  pointer('pointermove', 1, 100, 80)
  tick()
  assert.ok(group.rotation.y > initial && group.rotation.x > 0)
  pointer('pointerdown', 2, 200, 80)
  pointer('pointermove', 2, 225, 80)
  tick()
  near(wide / v.span, 1.25)
  pointer('pointercancel', 2)
  pointer('lostpointercapture', 1)
  pointer('pointermove', 1, 500, 200)
  assert.equal(frames.size, 0)
  for (const deltaY of [-800, 800]) {
    for (let i = 0; i < 15; i++) assert.ok(box.emit('wheel', { deltaY }))
    assert.equal(frames.size, 1, '合并连续滚动的绘制请求')
    tick()
    near(wide / v.span, deltaY < 0 ? 5 : 0.76)
  }
  box.emit('dblclick')
  tick()
  near(v.span, wide)
  near(group.rotation.y, 0)
  assert.ok(!box.emit('keydown', { key: 'Tab' }))
  for (const key of ['ArrowRight', 'ArrowUp', '+']) assert.ok(box.emit('keydown', { key }))
  tick()
  assert.ok(group.rotation.y > 0 && group.rotation.x < 0 && wide / v.span > 1)
  box.emit('keydown', { key: 'Home' })
  tick()
  near(group.rotation.x, 0)
  near(group.rotation.y, 0)
  near(v.span, wide)
  disposal.get(item)(0)
  const target = v.button('head'),
    draws = v.draws
  box.emit('wheel', { deltaY: 200 })
  handle.dispose()
  handle.dispose()
  shelf.emit('click', { target })
  box.emit('dblclick')
  clean(v)
  assert.equal(v.draws, draws)
  assert.equal(v.clears, 1)
  disposal.get(item)(1)
  lineCheck?.(1)
}

async function transitionChecks() {
  reduced = false
  const v = room(),
    handle = v.open(2),
    item = await handle.loaded
  assert.equal(v.button('motion').textContent, '暂停')
  tick(18)
  assert.ok(v.group.rotation.y > 0.01)
  document.hidden = true
  document.emit('visibilitychange')
  const before = v.draws
  tick(18)
  assert.equal(frames.size, 0)
  assert.equal(v.draws, before)
  document.hidden = false
  document.emit('visibilitychange')
  tick(2)
  assert.ok(v.draws > before)
  v.box.emit('pointerdown', { button: 0, pointerId: 4, clientX: 16, clientY: 22 })
  v.box.emit('pointerup', { pointerId: 4 })
  assert.equal(v.button('motion').textContent, '轻转')
  const wide = v.span
  v.click('head')
  assert.ok(v.span < wide && v.span > wide / 3, '非舒缓模式有平滑过渡')
  tick(100)
  assert.equal(frames.size, 0)
  near(item.node.position.y, -0.618)
  v.click('wide')
  v.canvas.emit('webglcontextlost')
  handle.dispose()
  clean(v)
  disposal.get(item)(1)
  reduced = true
}
async function asynchronousChecks() {
  const v = room(),
    base = request,
    hold = Promise.withResolvers()
  request = (url) => (url === media['steel1.bin'] ? hold.promise.then(() => base(url)) : base(url))
  const slow = v.open(1)
  slow.dispose()
  clean(v)
  const active = v.open(7),
    dagger = await active.loaded
  const shelf = v.shelf,
    draws = v.draws
  hold.resolve()
  const staleBow = await slow.loaded
  disposal.get(staleBow)(1)
  disposal.get(dagger)(0)
  assert.equal(v.gets, 1)
  assert.equal(v.draws, draws)
  assert.equal(v.shelf, shelf)
  assert.equal(v.canvas.parentNode, v.box)
  assert.equal(v.click('head'), 'true')
  active.dispose()
  disposal.get(dagger)(1)
  clean(v)
  // A detached root and a cancelled fetch failure must not mount or warn.
  request = base
  const detached = v.open(5)
  v.root.isConnected = false
  disposal.get(await detached.loaded)(1)
  detached.dispose()
  assert.equal(v.gets, 1)
  clean(v)
  v.root.isConnected = true
  request = async () => new Response(null, { status: 404 })
  const cancelled = v.open(3)
  cancelled.dispose()
  await assert.rejects(cancelled.loaded, /加载失败/)
  await Promise.resolve()
  assert.deepEqual(warnings, [])
  const failed = v.open(3)
  await assert.rejects(failed.loaded, /加载失败/)
  await Promise.resolve()
  assert.equal(warnings.length, 1)
  assert.match(warnings.shift()[1].message, /加载失败/)
  clean(v)
  request = base
  const unavailable = showcase(v.root, 3, () => {
    throw new Error('WebGL disabled')
  })
  const unmounted = await pending
  await Promise.resolve()
  assert.equal(warnings.length, 1)
  assert.equal(warnings.shift()[1].message, 'WebGL disabled')
  disposal.get(unmounted)(1)
  unavailable.dispose()
  clean(v)
  const retry = v.open(3),
    spear = await retry.loaded
  assert.ok(v.box.classList.contains('has-steel'))
  assert.equal(v.group.children[0], spear.node)
  retry.dispose()
  disposal.get(spear)(1)
  clean(v)
}
try {
  await loaderChecks()
  for (const id of ids) await firstOpen(id)
  await transitionChecks()
  await asynchronousChecks()
  assert.deepEqual(warnings, [])
  console.log(
    '八件真实兵装回归通过。' +
      aspects.length +
      ' 种宽高比，全转角最大占幅 ' +
      (100 * peak).toFixed(2) +
      '%。已检查首开、镜头、输入、暂停、迟到加载、降级重试和释放。'
  )
} finally {
  for (const url of Object.values(media)) URL.revokeObjectURL(url)
}
