import assert from 'node:assert/strict'
import test from 'node:test'
import { existsSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import * as T from 'three'
import * as utils from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { game, bundle, clock, Element, noop, root, fromAssets } from './support.mjs'

// Keep Three's classes and the avatar, skinning, animation and disposal code.
// Substitute only the WebGL renderer and the browser image decoder.
const stage = bundle(null, {
  stdin: {
    resolveDir: game,
    contents:
      "import './stage/index';export {texture as getTexture,purge} from './stage/silks';export {visitor} from './stage/partner'",
  },
  external: ['three'],
  format: 'cjs',
})
const arrays = { Int8Array, Uint8Array, Uint16Array, Int16Array, Uint32Array, Float32Array, Float64Array }
function room({ texture, fetch = fromAssets, render } = {}) {
  const { api, advance: tick, frames, observers } = clock()
  const failures = [],
    renderers = [],
    textures = []
  const window = Object.assign(new Element(), {
    devicePixelRatio: 2,
    Gestures: { poses: new Proxy({}, { get: () => ({ focus: [] }) }) },
    Studio: { poster: () => '<img>' },
  })
  const document = Object.assign(new Element(), {
    createElement: () => new Element(),
    getElementById: () => null,
    hidden: false,
    body: root(),
  })
  class Renderer {
    domElement = new Element()
    draws = 0
    renderLists = { dispose: noop }
    constructor() {
      renderers.push(this)
    }
    setSize(w, h) {
      this.domElement.width = Math.floor(w * this.ratio)
      this.domElement.height = Math.floor(h * this.ratio)
    }
    setPixelRatio(r) {
      this.ratio = r
    }
    render(scene) {
      this.scene = scene
      this.draws++
      render?.(this)
    }
    dispose() {
      this.closed = true
    }
  }
  class TextureLoader {
    async loadAsync(url) {
      if (!existsSync(game + url)) throw Error('Missing ' + url)
      const map = texture ? await texture(url) : new T.Texture()
      const stats = { url, disposals: 0 }
      textures.push(stats)
      map.addEventListener('dispose', () => stats.disposals++)
      return map
    }
  }
  const env = {
    ...arrays,
    ...api,
    window,
    document,
    fetch,
    Response,
    TextDecoder,
    DecompressionStream,
    require: (name) => {
      if (name === 'three') return { ...T, WebGLRenderer: Renderer, TextureLoader }
      assert.equal(name, 'three/examples/jsm/utils/BufferGeometryUtils.js')
      return utils
    },
    console: { ...console, error: (...msg) => failures.push(msg) },
  }
  const module = { exports: {} }
  runInNewContext(stage, { ...env, module }, { filename: 'stage/index.js' })
  async function until(check) {
    const deadline = Date.now() + 5000
    while (!check()) {
      if (failures[0]) throw failures[0][1]
      if (Date.now() > deadline) throw Error('Timed out waiting for a scene')
      await new Promise((resolve) => setImmediate(resolve))
    }
    await Promise.resolve()
  }
  function mount(id = 1, key = 'field') {
    const outer = root()
    const current = window.StarRoom.mount(outer, { id, key, name: 'Hero', asset: (key) => 'assets/' + key })
    return { ...current, outer }
  }
  return { mount, tick, until, renderers, textures, frames, observers, window, ...module.exports }
}
async function opened(s, id = 1) {
  const before = s.renderers.at(-1)?.draws || 0
  const handle = s.mount(id)
  await s.until(() => s.renderers.at(-1)?.draws > before)
  const renderer = s.renderers.at(-1)
  assert.ok(handle.outer.classes.has('on-model'))
  assert.ok(renderer.scene.children[0].children.some((p) => p.isSkinnedMesh))
  return { handle, renderer, model: renderer.scene.children[0] }
}
test('重复退出试衣间后重进，旧计时器不会移走在场角色', async () => {
  const s = room()
  const first = await opened(s)
  first.handle.dispose()
  first.handle.dispose()
  const active = await opened(s)
  s.tick(24_000)
  const intact =
    active.renderer.scene.children[0] === active.model && active.model.children.some((p) => p.isSkinnedMesh)
  active.handle.dispose()
  s.tick(24_000)
  assert.ok(intact, 'Old retirement timer disposed the displayed hero')
})

test('正常退出后释放分离的 DOM、纹理和空闲大画布', async () => {
  const s = room(),
    { handle, renderer } = await opened(s)
  const canvas = renderer.domElement
  const before = canvas.width * canvas.height
  assert.ok(before > 1_000_000)
  handle.dispose()
  s.tick(24_000)
  await new Promise((resolve) => setImmediate(resolve))
  assert.equal(s.frames.size, 0)
  assert.equal(s.observers.size, 0)
  assert.ok(s.textures.length > 0 && s.textures.every((t) => t.disposals === 1))
  assert.deepEqual(
    {
      attached: !!canvas.parentNode,
      large: !renderer.closed && canvas.width * canvas.height > 65536,
    },
    { attached: false, large: false }
  )
})

test('房间回收倒计时不应缩小或移除正在使用的兵装图鉴画布', async () => {
  const s = room(),
    { handle, renderer } = await opened(s)
  handle.dispose()
  const parent = root(),
    box = parent.querySelector('.fc-arm')
  const inspector = s.window.StarRoom.armory(parent, 1)
  await s.until(() => box.classes.has('has-steel'))
  const canvas = renderer.domElement
  const width = canvas.width
  assert.ok(width > 500)
  s.tick(24_000)
  assert.equal(canvas.parentNode, box)
  assert.equal(canvas.width, width)
  assert.equal(renderer.scene.children[0].children[0].name, 'steel1')
  inspector.dispose()
  s.tick(24_000)
  assert.equal(s.frames.size, 0)
  assert.ok(renderer.closed || canvas.width * canvas.height <= 65536)
})

test('离开试衣间后，迟于回收时限才到达的武器不会留下大画布', async () => {
  const gate = Promise.withResolvers()
  let requested = false
  const s = room({ fetch:async path=>{
    if(path==='assets/steel2.bin'){requested=true;await gate.promise}
    return fromAssets(path)
  }})
  const { handle, renderer } = await opened(s,1)
  const canvas = renderer.domElement
  assert.ok(canvas.width*canvas.height>1e6)
  handle.dispose()
  const second=s.mount(2)
  await s.until(()=>requested)
  second.dispose()
  s.tick(24_000)
  gate.resolve()
  await s.until(()=>s.textures.length>0&&s.textures.every(t=>t.disposals===1))
  assert.equal(s.frames.size,0)
  assert.equal(s.observers.size,0)
  assert.ok(renderer.closed||canvas.width*canvas.height<=65536)
})

test('第一位角色的武器迟到不能覆盖第二位角色的模型', async () => {
  const gate = Promise.withResolvers()
  let requested = false
  const s = room({
    fetch: async (path) => {
      if (path === 'assets/steel1.bin') {
        requested = true
        await gate.promise
      }
      return fromAssets(path)
    },
  })
  const first = s.mount(1)
  await s.until(() => requested)
  first.dispose()
  const active = await opened(s, 2)
  assert.ok(active.model.getObjectByName('steel2'))
  gate.resolve()
  await s.until(() => s.textures.some((t) => t.disposals > 0))
  s.tick(25_000)
  assert.equal(active.renderer.scene.children[0], active.model)
  assert.ok(active.model.getObjectByName('steel2'))
  assert.equal(s.frames.size, 1)
  active.handle.dispose()
  s.tick(25_000)
  await new Promise((resolve) => setImmediate(resolve))
  assert.ok(s.textures.every((t) => t.disposals === 1))
})

test('上一轮被清理的贴图迟到失败，不会误删已成功的新缓存', async () => {
  let count = 0
  const gate = Promise.withResolvers()
  const s = room({ texture: () => (++count === 1 ? gate.promise : new T.Texture()) })
  const old = s.getTexture('detail.png')
  s.purge()
  const good = await s.getTexture('detail.png')
  const retired = assert.rejects(old, /delayed/)
  gate.reject(new Error('delayed'))
  await retired
  const fresh = await s.getTexture('detail.png')
  s.purge()
  await new Promise((resolve) => setImmediate(resolve))
  assert.deepEqual(
    { same: fresh === good, reads: count, disposals: s.textures.map((t) => t.disposals) },
    { same: true, reads: 2, disposals: [1] }
  )
})
test('首次绘制之后的渲染异常也能停止时钟，并显示原画回退', async () => {
  const s = room({
    render: (r) => {
      if (r.draws > 1) throw new Error('Synthetic late render failure')
    },
  })
  const { handle, renderer } = await opened(s)
  const view = renderer.domElement.parentNode
  let uncaught
  try {
    s.tick()
  } catch (error) {
    uncaught = error.message
  }
  const actual = {
    uncaught,
    ticking: s.frames.size,
    displaying: handle.outer.classes.has('on-model'),
    fallback: !!view.fallback,
  }
  handle.dispose()
  s.tick(24_000)
  assert.deepEqual(actual, { uncaught: undefined, ticking: 0, displaying: false, fallback: true })
})
// Exercise the actual visitor and the real binary butterfly. A smooth change in
// playback speed cannot retroactively rescale one minute of idle wing motion.
async function orbit(idleSeconds) {
  const guest = await room().visitor(1)
  const h = { root: new T.Group(), joints: { Hand_R: new T.Object3D() } }
  const { tick, pivot, dispose } = guest.attach(h)
  const wing = pivot.getObjectByName('fore.R')
  const dt = 1 / 60
  tick(h, { act: 'idle', age: 0, t: 0 }, dt, true)
  for (let i = 1; i <= idleSeconds * 60; i++) tick(h, { act: 'idle', age: i * dt, t: i * dt }, dt, false)
  const last = wing.quaternion.clone()
  let maxStep = 0,
    total = 0,
    at = 0
  for (let i = 1; i <= 6.6 * 60; i++) {
    tick(h, { act: 'familiar', age: i * dt, t: idleSeconds + i * dt }, dt, false)
    const delta = last.angleTo(wing.quaternion)
    if (delta > maxStep) {
      maxStep = delta
      at = i * dt
    }
    last.copy(wing.quaternion)
    total += delta
  }
  dispose()
  return {
    idleSeconds,
    maxDegrees: +((maxStep * 180) / Math.PI).toFixed(2),
    at: +at.toFixed(3),
    totalRadians: +total.toFixed(2),
  }
}
test('唤灵拍翼速度不随先前待机时间增加', async () => {
  const data = []
  for (const seconds of [0, 10, 60, 180]) data.push(await orbit(seconds))
  // Under 3.4 Hz normal flight the maximum angular speed at 60 fps is about
  // 17 degrees/frame. Leave extra room for modulation of the downstroke.
  for (const row of data) {
    assert.ok(row.maxDegrees < 25, JSON.stringify(row))
    assert.ok(row.totalRadians > 30 && row.totalRadians < data[0].totalRadians * 1.35, JSON.stringify(row))
  }
})
