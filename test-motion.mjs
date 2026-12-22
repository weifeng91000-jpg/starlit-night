import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const env = vm.createContext({})
env.window = env
for (const f of ['motion.js', 'transfer.js', 'gestures.js', 'links.js', 'touch.js', 'tryst.js'])
  vm.runInContext(fs.readFileSync(new URL(f, import.meta.url), 'utf8'), env, { filename: f })
const wardrobe = vm.runInContext('Wardrobe', env)
const { clips, faceKeys, hz } = env.MotionTracks
assert.equal(hz, 30)
assert.equal(Object.keys(clips).length, 7)
assert.deepEqual(clips.idle[0], clips.idle.at(-1))
for (const [name, track] of Object.entries(clips)) {
  assert.ok(track.length >= hz, name)
  for (const frame of track) assert.equal(frame.length, 21 + faceKeys.length)
}
let worst = 0
for (const key of Object.keys(env.Gestures.poses)) {
  const id = +key[0]
  const p = env.Retarget.player(id, key.slice(2), false)
  const out = {}
  const push = (name, ...v) => {
    assert.ok(v.every(Number.isFinite), name)
    out[name] = v
  }
  const tick = () => {
    const prev = out.liftY
    p.update(1 / 60, push)
    if (prev) worst = Math.max(worst, ...prev.map((v, k) => Math.abs(v - out.liftY[k])))
  }
  let blink = 0
  for (let i = 0; i < 60 * 18; i++) {
    tick()
    blink = Math.max(blink, out.expression[0])
  }
  assert.ok(blink > 0.96)
  // The cheek response closes both eyes for the first two actors. The fox
  // alternates the leading eye even when an idle blink overlaps the gesture.
  const [, first, second] = env.Gestures.reply(id, key.slice(2), 1)
  for (const [turn, line] of [first, second].entries()) {
    p.speak(1, line, turn)
    let visible = false
    for (let frame = 0; frame < 90; frame++) {
      tick()
      const eyes = out.expression
      if (eyes[turn] > 0.95 && (id === 3 ? eyes[1 - turn] < 0.4 : eyes[1 - turn] > 0.95)) visible = true
    }
    assert.ok(visible, key + ' cheek response ' + turn)
  }
  const unique = new Set()
  for (let k = 0; k < 6; k++) {
    p.speak(k, '你好，很高兴见到你。', 0)
    const values = []
    for (let i = 0; i < 60 * 5.3; i++) {
      tick()
      if (i % 30 === 0) values.push([...out.liftY, ...out.lag, ...out.expression].map((n) => n.toFixed(3)).join('/'))
    }
    unique.add(values.join(','))
  }
  assert.equal(unique.size, 6)
  for (let i = 0; i < 450; i++) {
    if (i % 17 === 0) p.speak(i % 6, '切换', i % 2)
    tick()
  }
}
console.log(
  '待机循环、三人七套装扮、六种动作、自动眨眼、连续触碰通过。60 fps 采样下最大单帧挂点纵向位移',
  worst.toFixed(2),
  '原画像素',
)
assert.ok(worst < 0.8)
// The left and right ears, flower and grip must be completely bound even after
// the head movement is reduced. Check the actual buffers consumed by WebGL.
for (const name of Object.keys(env.Gestures.poses)) {
  const [id, key] = name.split('-')
  const w = 176,
    h = 240
  for (const variant of ['wide', 'portrait', 'full']) {
    const art = wardrobe.picture((s) => s, +id, key, variant)
    const box = art
      .match(/viewBox="([^"]+)"/)[1]
      .split(' ')
      .map(Number)
    const pose = env.Companion.poseFor(+id, key, box)
    const a = env.Links.bind(+id, key, box, w, h)
    const at = ([x, y], offset = 0) => {
      assert.ok(x >= 0 && x <= box[2] && y >= 0 && y <= box[3], name + ' ' + variant + ' out of bounds')
      return a[8 * (Math.round((y * h) / box[3]) * (w + 1) + Math.round((x * w) / box[2])) + offset]
    }
    for (const anchor of [pose.zones[0], ...(pose.ears || [])])
      assert.equal(at(anchor), 1, name + ' ' + variant + ' head attachment')
    assert.equal(at(pose.arm.slice(4), 3), 1, name + ' ' + variant + ' grip')
    for (const weight of a) assert.ok(weight >= 0 && weight <= 1)
  }
  const actor = env.Retarget.player(+id, key, false)
  const poseState = {}
  const baseline = env.Retarget.player(+id, key, false)
  const rest = {}
  const tick = () => {
    actor.update(1 / 60, (name, ...v) => {
      poseState[name] = v
    })
    baseline.update(1 / 60, (name, ...v) => {
      rest[name] = v
    })
  }
  for (let j = 0; j < 120; j++) tick()
  assert.equal(poseState.grip[0], 0)
  actor.speak(3, '牵手', 0)
  let wrist = 0,
    pendant = 0
  for (let j = 0; j < 480; j++) {
    tick()
    wrist = Math.max(wrist, Math.abs(poseState.liftY[3]))
    pendant = Math.max(pendant, Math.abs(poseState.lag[3]))
  }
  assert.ok(wrist > 0.5 && pendant > 0.05, name + ' hand linked')
  assert.ok(Math.abs(poseState.lag[3] - rest.lag[3]) < 0.005, name + ' settled')
  assert.ok(Math.abs(poseState.grip[0]) < 0.001)
}
console.log('七套头饰和握持点满权重绑定通过。手部动作、垂饰跟随和停下后的衰减通过。')
