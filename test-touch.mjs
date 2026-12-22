import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
const env = vm.createContext({})
env.window = env
for (const file of ['gestures.js', 'touch.js', 'tryst.js']) {
  vm.runInContext(readFileSync(new URL(file, import.meta.url), 'utf8'), env, { filename: file })
}
const { Companion, Gestures } = env
const wardrobe = vm.runInContext('Wardrobe', env)
const secondary = { '1-field': 0, '2-field': 3, '3-field': 0, '1-night': 3, '2-night': 3, '3-night': 0 }
const windows = [
  [1440, 900],
  [390, 844],
  [745, 757],
  [1280, 720],
]
let seen = 0
for (const id of [1, 2, 3]) {
  for (const key of wardrobe.keys(id)) {
    let sourceArm
    const beam=wardrobe.picture(s=>s,id,key,'cutin')
    const [cx,cy,cw,ch]=beam.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number)
    const source=wardrobe.picture(s=>s,id,key,'full')
    const [sx,sy,sw,sh]=source.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number)
    assert.ok(cx>=sx && cy>=sy && cx+cw<=sx+sw && cy+ch<=sy+sh)
    assert.match(beam,/xMidYMid slice/)
    for (const [x,y] of Companion.poseFor(id,key,[sx,sy,sw,sh]).eyes) {
      assert.ok(Math.abs(sx+x-cx-cw/2)<cw*.27, '近景横向眼部出框 '+key)
      assert.ok(Math.abs(sy+y-cy-ch/2)<ch*.24, '近景纵向眼部出框 '+key)
    }
    for (const variant of ['full', 'wide', 'portrait']) {
      const art = wardrobe.picture((s) => s, id, key, variant)
      const box = art
        .match(/viewBox="([^"]+)"/)[1]
        .split(' ')
        .map(Number)
      const pose = Companion.poseFor(id, key, box)
      const arm = pose.arm.map((v, i) => v + box[i % 2])
      sourceArm ??= arm
      assert.deepEqual(arm, sourceArm, id + key + ' ' + variant + ' arm pivot changed in source artwork')
      assert.equal(Companion.hit(pose, ...pose.arm.slice(4)), 3)
      if (pose.extra) assert.equal(Companion.hit(pose, ...pose.extra), secondary[id + '-' + key], id + key + ' extra')
      assert.equal(pose.zones.length, 6)
      assert.equal(new Set(pose.focus).size, 6)
      const lines = new Set()
      for (const [i, [x, y]] of pose.zones.entries()) {
        assert.ok(x > 0 && x < box[2] && y > 0 && y < box[3])
        assert.equal(Companion.hit(pose, x, y), i)
        const [label, first, again] = Gestures.reply(id, key, i)
        assert.ok(label && first && again)
        lines.add(first)
        lines.add(again)
        for (const [w, h] of [
          [580, 720],
          [430, 633],
          [310, 528],
        ]) {
          const scale = Math.max(w / box[2], h / box[3]),
            left = (w - scale * box[2]) / 2
          const px = Math.round(x * scale + left),
            py = Math.round(y * scale)
          assert.equal(Companion.hit(pose, (px - left) / scale, py / scale), i)
        }
      }
      assert.equal(lines.size, 12)
      for (const [x, y] of pose.eyes) assert.equal(Companion.hit(pose, x, y), 1, id + key + ' eye ' + x + ' ' + y)
      assert.equal(Companion.hit(pose, ...pose.lip), 1)
      assert.equal(Companion.hit(pose, 0, box[3]), -1)
      if (variant === 'full') {
        for (const [w, h] of windows) probeArt(id, key, box, w, h)
      }
    }
    seen++
  }
}
assert.equal(seen, 7)
console.log('通过三人七套装扮、42 处触点与二次回应、面部定位、全图和近景取景及三种显示尺寸的坐标测试。')
for (const key of ['3-field', '3-night']) {
  const pose = Gestures.poses[key]
  for (const [x, y] of pose.ears) assert.equal(Companion.hit(pose, x, y), 0)
}
console.log('绯雪的两套造型分别测试了左右耳朵与花饰。')

// A raw click on the enlarged painting and a second click via its menu must
// reach the same character part. Exercise mount() and the projected markers,
// rather than assuming that each marker is centred in its source hit ellipse.
function probeArt(id, key, box, w, h) {
  const noop = () => {}
  const calls = []
  const node = () => ({
    classList: { add: noop, remove: noop, toggle: noop },
    style: { setProperty: noop },
    setAttribute: noop,
    remove: noop,
    set innerHTML(html) {
      this.children = [...html.matchAll(/data-zone="(\d+)"/g)].map(([, zone]) => ({ ...node(), dataset: { zone } }))
    },
  })
  const root = node(),
    parent = node()
  let wide
  root.classList.toggle = (name, on) => {
    if (name === 'art-landscape') wide = on
  }
  parent.querySelector = () => ({ getAttribute: () => box.join(' ') })
  root.querySelector = (q) => (q === '.live-enlarge' ? parent : null)
  const parts = {}
  root.append = parent.append = (el) => {
    parts[el.className] = el
  }
  const mobile = w <= 610 || w / h <= 0.83,
    ratio = box[2] / box[3]
  const cap = (mobile ? 0.88 * h - 218 : 0.84 * h - 156) * ratio
  const size = Math.min(0.94 * w - 38, (ratio > 1 ? 1100 : 550) - 38, cap)
  const width = Math.round(size),
    height = Math.round(size / ratio)
  Object.assign(env, {
    document: {
      querySelector: () => ({}),
      createElement: () =>
        Object.assign(node(), {
          clientWidth: width,
          clientHeight: height,
          getBoundingClientRect: () => ({ left: 37, top: 71 }),
        }),
    },
    matchMedia: () => ({ matches: mobile }),
    ResizeObserver: class {
      observe() {}
      disconnect() {}
    },
    setTimeout: noop,
    clearTimeout: noop,
    PortraitRig: { mount: () => ({ speak: (...args) => calls.push(args), dispose: noop }) },
  })
  const rig = Companion.mount(root, { id, key, scope: 'art', sfx: noop })
  assert.equal(wide, ratio > 1)
  const plane = parts['touch-plane'],
    bar = parts['touch-menu']
  assert.equal(plane.children.length, 6)
  assert.equal(bar.children.length, 6)
  for (const [i, spot] of plane.children.entries()) {
    const [, first, again] = Gestures.reply(id, key, i)
    plane.onclick({
      clientX: 37 + Math.round(parseFloat(spot.style.left)),
      clientY: 71 + Math.round(parseFloat(spot.style.top)),
      target: { closest: () => null },
    })
    assert.deepEqual(calls.at(-1), [i, first, 0], id + key + ' marker ' + i)
    bar.onclick({ target: { closest: () => bar.children[i] } })
    assert.deepEqual(calls.at(-1), [i, again, 1])
    assert.equal(parts['touch-quote'].textContent, '「' + again + '」')
  }
  assert.equal(calls.length, 12)
  rig.dispose()
}
console.log('首页、放大与剧情取景的手臂转轴一致，四种窗口下 42 个放大原画提示点与菜单的二次回应通过。')
