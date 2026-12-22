// Offline by design. Exercise the public mixer with a deterministic context
// which sums the real AudioBuffer samples through the actual gain ramps.
// No sound device, browser, network or external libraries are involved.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const install = new Function(
  'window',
  'setTimeout',
  'clearTimeout',
  readFileSync(new URL('score.js', import.meta.url), 'utf8')
)
const rate = 24000
const at = (t) => Math.round(t * rate)
class Param {
  value = 1
  points = []
  cancelScheduledValues(time) {
    this.points = this.points.filter((p) => p.time < time)
  }
  setValueAtTime(value, time) {
    this.points.push({ value, time })
  }
  linearRampToValueAtTime(value, time) {
    this.points.push({ value, time, linear: true })
  }
  read(t) {
    let v = this.value,
      start = 0
    for (const p of this.points) {
      if (t < p.time) return p.linear ? v + ((p.value - v) * (t - start)) / (p.time - start) : v
      v = p.value
      start = p.time
    }
    return v
  }
}
class Meter {
  frames = 0
  peak = 0
  energy = 0
  sides = 0
  step = 0
  dc = 0
  last = 0
  fingerprint = 0
  add(l, r) {
    this.peak = Math.max(this.peak, Math.abs(l), Math.abs(r))
    this.energy += l * l + r * r
    this.sides += (l - r) ** 2
    this.step = Math.max(this.step, Math.abs(l - this.last))
    this.last = l
    this.dc += l + r
    if (this.frames % 431 === 0) this.fingerprint = (Math.imul(this.fingerprint, 127) + Math.round((l + r) * 1e6)) | 0
    this.frames++
  }
  get rms() {
    return Math.sqrt(this.energy / (2 * this.frames))
  }
}
function mixer() {
  const jobs = new Map(),
    events = new Map(),
    active = new Set(),
    starts = []
  let now = 0,
    nextId = 1,
    ctx = null,
    calls = 0,
    closed = 0,
    maxSources = 0
  let meter = new Meter(),
    latest
  const timer = (fn, ms) => {
    assert.ok(Number.isFinite(ms) && ms > 0)
    const id = nextId++
    jobs.set(id, { t: now + ms / 1000, fn })
    return id
  }
  function advance(seconds) {
    const until = now + seconds
    while (now < until) {
      let then = until
      for (const job of jobs.values()) then = Math.min(then, job.t)
      if (ctx && ctx.state === 'running') {
        const first = at(ctx.currentTime),
          last = at(ctx.currentTime + then - now)
        for (let frame = first; frame < last; frame++) {
          let l = 0,
            r = 0,
            voices = 0
          for (const src of active) {
            if (frame < src.at) continue
            if (frame >= src.end) {
              active.delete(src)
              src.onended?.()
              continue
            }
            const index = frame - src.at
            const { channels } = src.buffer
            let gain = 1,
              n = src.out
            while (n !== ctx.destination) {
              assert.ok(!n.disconnected, 'A shared gain bus was released before its final source')
              gain *= n.gain.read(frame / rate)
              n = n.out
            }
            l += channels[0][index] * gain
            r += channels[1][index] * gain
            voices++
          }
          maxSources = Math.max(maxSources, voices)
          meter.add(l, r)
        }
        ctx.currentTime += then - now
      }
      now = then
      for (const [id, job] of jobs)
        if (job.t <= now) {
          jobs.delete(id)
          job.fn()
        }
    }
  }
  class Context {
    state = 'running'
    currentTime = 0
    destination = {}
    constructor() {
      calls++
      ctx = this
    }
    createBuffer(n, length, sampleRate) {
      assert.equal(n, 2)
      assert.equal(sampleRate, rate)
      const channels = [new Float32Array(length), new Float32Array(length)]
      return { length, duration: length / rate, channels, getChannelData: (i) => channels[i] }
    }
    createGain() {
      return {
        gain: new Param(),
        connect(node) {
          this.out = node
        },
        disconnect() {
          this.disconnected = true
        },
      }
    }
    createBufferSource() {
      return {
        connect(node) {
          this.out = node
        },
        disconnect() {
          active.delete(this)
        },
        start(t) {
          assert.ok(t >= ctx.currentTime)
          this.at = at(t)
          this.end = this.at + this.buffer.length
          active.add(this)
          starts.push({ t, length: this.buffer.duration })
          latest = this.buffer
        },
        stop(t) {
          this.end = Math.min(this.end, at(t))
        },
      }
    }
    async suspend() {
      this.state = 'suspended'
    }
    async resume() {
      this.state = 'running'
    }
    async close() {
      closed++
      this.state = 'closed'
    }
  }
  const document = {
    hidden: false,
    addEventListener(type, fn) {
      events.set(type, fn)
    },
    removeEventListener(type, fn) {
      assert.equal(fn, events.get(type))
      events.delete(type)
    },
  }
  const world = { document, AudioContext: Context }
  install(world, timer, (id) => jobs.delete(id))
  const score = world.Score.create()
  function hidden(value) {
    document.hidden = value
    events.get('visibilitychange')()
  }
  function end() {
    score.dispose()
    score.dispose()
    assert.equal(jobs.size, 0)
    assert.equal(events.size, 0)
    assert.equal(active.size, 0)
    assert.equal(closed, calls)
    assert.ok(calls <= 1)
  }
  return {
    score,
    advance,
    hidden,
    end,
    starts,
    reset: () => (meter = new Meter()),
    get stats() {
      return meter
    },
    get active() {
      return active.size
    },
    get ctx() {
      return ctx
    },
    get example() {
      return latest?.channels[0]
    },
    get rendered() {
      return latest
    },
    get maxSources() {
      return maxSources
    },
  }
}

const musical = [
  ['home', 1],
  ['home', 2],
  ['home', 3],
  ['afterhours', 1],
  ['afterhours', 2],
  ['tryst', 3],
  ['frontier', 1],
  ['battle', 1],
  ['battle', 1, { boss: true }],
  ['summon', 2],
]
for (let chapter = 2; chapter <= 6; chapter++)
  for (const state of [{}, { battle: true }, { battle: true, boss: true }])
    musical.push(['frontier', 1, { chapter, ...state }])
const hashes = new Set(),
  volume = []
let seconds = 0,
  max = 0
for (const scene of musical) {
  const x = mixer()
  x.score.set({ enabled: true, music: 1, effects: 0 })
  x.score.scene(...scene)
  assert.equal(x.ctx, null)
  x.score.play('unlock')
  x.advance(0.1)
  assert.equal(x.starts.length, 1)
  for (let i = 0; i < 27; i++) x.score.scene(...scene)
  x.advance(0.61)
  assert.equal(x.starts.length, 1)
  // Let all sixteen bars play and reach a second pass. The remaining
  // regional arrangements share the same score, so sample four bars.
  const regional = !!scene[2]?.chapter
  x.advance(regional ? 11 : 64)
  const m = x.stats
  seconds += m.frames / rate
  max = Math.max(max, m.peak)
  assert.ok(m.peak < 0.35 && m.peak > 0.04)
  assert.ok(m.rms > 0.008 && m.rms < 0.045)
  assert.ok(Math.abs(m.dc) / (2 * m.frames) < 0.00015)
  assert.ok(m.step < 0.09)
  assert.ok(m.sides / m.energy > 0.015)
  assert.ok(x.starts.length > (regional ? 3 : 16) && x.maxSources <= 2)
  for (let j = 1; j < x.starts.length; j++) {
    const old = x.starts[j - 1]
    const overlap = old.t + old.length - x.starts[j].t
    assert.ok(Math.abs(overlap - 1.36) < 0.001)
  }
  hashes.add(m.fingerprint)
  volume.push(m.rms)
  x.end()
}
assert.equal(hashes.size, musical.length)
for (let id = 0; id < 3; id++) assert.ok(volume[id + 3] < volume[id])
const weapons = Array.from({ length: 8 }, (_, i) => 'weapon' + (i + 1))
const contacts = [...weapons, 'draftPick', 'draftLock']
const cueList = [
  'tap',
  'page',
  'hit',
  'magic',
  'win',
  'letter',
  'seal',
  'shimmer',
  'corona',
  'SR',
  'SSR',
  'UR',
  'tide0',
  'tide1',
  'tide2',
  'tideDemo0',
  'tideDemo1',
  'duet121','duet122','duet131','duet133','duet232','duet233',
  ...contacts,
]
const cueIds = new Set(),
  peaks = {}
function power(buffer, hz, start, len) {
  let cos = 0,
    sin = 0
  const first = at(start),
    n = at(len)
  for (let i = 0; i < n; i++) {
    const angle = (2 * Math.PI * i * hz) / rate
    cos += buffer[first + i] * Math.cos(angle)
    sin += buffer[first + i] * Math.sin(angle)
  }
  return cos * cos + sin * sin
}
for (const cue of cueList) {
  const x = mixer()
  x.score.set({ music: 0, effects: 1 })
  x.score.play(cue)
  if (cue.startsWith('tideDemo')) {
    const melody = cue.endsWith('0') ? [0, 2, 1, 0] : [2, 0, 1, 2]
    melody.forEach((n, i) => {
      const peaks = [329.63, 440, 554.37].map((hz) => power(x.example, hz, 0.035 + i * 0.36, 0.21))
      assert.equal(peaks.indexOf(Math.max(...peaks)), n)
      assert.ok(peaks[n] > 2.5 * Math.max(...peaks.filter((_, k) => k !== n)))
    })
  }
  x.advance(2.2)
  const m = x.stats
  seconds += m.frames / rate
  max = Math.max(max, m.peak)
  assert.ok(m.rms > 0.002 && m.peak < 0.38)
  assert.equal(x.starts.length, 1)
  assert.equal(x.active, 0)
  cueIds.add(m.fingerprint)
  peaks[cue] = m.peak
  x.end()
}
assert.equal(cueIds.size, cueList.length)
assert.ok(peaks.UR > peaks.SSR && peaks.SSR > peaks.SR)

// The cold pass must synthesize one stereo voice per hit. A second pass
// at half gain must reuse that exact buffer, including both dagger cuts.
const rack = mixer(), bank = new Map()
let bytes = 0
rack.score.set({ enabled: false })
contacts.forEach(cue => rack.score.play(cue))
assert.equal(rack.ctx, null)
rack.score.set({ enabled: true, music: 0, effects: 1 })
for (const cue of contacts) {
  rack.reset()
  rack.score.play(cue)
  const buf = rack.rendered
  bank.set(cue, buf)
  for (const ch of buf.channels) {
    bytes += ch.byteLength
    assert.ok(ch[0] === 0 && ch.at(-1) === 0)
    assert.ok(ch.subarray(0, 12).every(v => Math.abs(v) < 0.026), cue + ' attack')
    assert.ok(ch.subarray(-120).every(v => Math.abs(v) < 0.001), cue + ' release')
  }
  rack.advance(0.82)
  const m = rack.stats
  assert.equal(rack.active, 0)
  assert.ok(m.step < 0.125 && m.peak <= 0.25, cue)
  assert.ok(Math.abs(m.dc) / (2 * buf.length) < 0.0003, cue + ' DC')
  assert.ok(m.sides / m.energy > 0.015 && m.sides / m.energy < 0.5, cue + ' stereo')
}
assert.ok(bytes <= 1024 ** 2)
assert.equal(new Set(bank.values()).size, contacts.length)
function meanSquare(channel, start, end) {
  const frames = channel.subarray(at(start), at(end))
  return frames.reduce((sum, v) => sum + v * v, 0) / frames.length
}
const [left, right] = bank.get('weapon7').channels
const cut = meanSquare(left, 0, 0.05), stab = meanSquare(right, 0.11, 0.16)
assert.ok(cut > 1.5 * meanSquare(right, 0, 0.05))
assert.ok(stab > 1.5 * meanSquare(left, 0.11, 0.16))
for (const ch of [left, right]) assert.ok(8 * meanSquare(ch, 0.075, 0.1) < Math.min(cut, stab))
const late = cue => meanSquare(bank.get(cue).channels[0], 0.25, 0.34)
assert.ok(late('weapon4') > 8 * late('weapon5'))
rack.score.set({ effects: 0.5 })
rack.advance(0.1)
for (const cue of contacts) {
  rack.reset()
  rack.score.play(cue)
  assert.equal(rack.rendered, bank.get(cue))
  rack.advance(0.82)
  assert.ok(Math.abs(rack.stats.peak - peaks[cue] * 0.5) < 0.0001)
}
rack.score.play('weapon6')
rack.advance(0.05)
rack.score.set({ effects: 0 })
contacts.forEach(cue => rack.score.play(cue))
rack.advance(0.2)
assert.equal(rack.active, 0)
assert.equal(rack.starts.length, 2 * contacts.length + 1)
rack.end()

// Match the 350 ms wind-up and 1010 ms beat used by the battle director.
const fight = mixer()
fight.score.set({ music: 1, effects: 1 })
fight.score.scene('frontier', 1, { chapter: 4, battle: true, boss: true })
for (const speed of [1, 0.5]) for (const cue of weapons) {
  fight.score.play('magic')
  fight.advance(0.35 * speed)
  const count = fight.starts.length
  fight.score.play(cue)
  assert.equal(fight.starts.length, count + 1)
  fight.advance(0.66 * speed)
}
assert.ok(fight.stats.peak < 0.5 && fight.stats.step < 0.14 && fight.maxSources <= 5)
max = Math.max(max, fight.stats.peak)
seconds += fight.stats.frames / rate
fight.end()
console.log('八种武器与争牌双声道通过。缓存 ' + bytes + ' 字节，原速及双倍速满音量混音峰值 ' + fight.stats.peak.toFixed(3) + '。')

const transition = mixer()
const { score: s } = transition
s.set({ enabled: false })
s.play('unlock')
assert.equal(transition.ctx, null)
s.set({ enabled: true, music: 0.8, effects: 0.95 })
s.scene('home', 1)
s.play('tap')
transition.advance(1)
for (const args of [
  ['home', 2],
  ['read', 2],
  ['tryst', 2],
  ['frontier', 1],
  ['frontier', 1, { battle: true }],
  ['frontier', 1, 'boss'],
  ['summon', 1],
]) {
  s.scene(...args)
  transition.advance(0.23)
}
for (const [name, sec] of [
  ['letter', 0.53],
  ['seal', 1.03],
  ['corona', 0.72],
  ['UR', 1.3],
]) {
  s.play(name)
  transition.advance(sec)
}
assert.ok(transition.stats.peak < 0.5)
assert.ok(transition.stats.step < 0.08)
s.pause(true)
transition.advance(0.18)
assert.equal(transition.ctx.state, 'suspended')
assert.equal(transition.active, 0)
s.scene('film', 1)
s.pause(false)
transition.advance(0.3)
assert.equal(transition.ctx.state, 'suspended')
s.scene('read', 1)
transition.advance(0.4)
assert.equal(transition.ctx.state, 'running')
transition.hidden(true)
transition.advance(0.2)
assert.equal(transition.ctx.state, 'suspended')
assert.equal(transition.active, 0)
transition.hidden(false)
transition.advance(0.7)
assert.equal(transition.ctx.state, 'running')
s.set({ enabled: false })
transition.advance(0.25)
assert.equal(transition.active, 0)
transition.end()

const spam = mixer()
spam.score.set({ music: 1, effects: 1 })
spam.score.scene('battle', 1, 'boss')
for (let j = 0; j < 1600; j++) {
  spam.score.play('tap')
  if (j % 3 === 0) spam.score.play(['UR', 'SSR', 'SR', 'magic', 'hit', 'win'][(j / 3) % 6])
  spam.advance(0.0025)
}
assert.ok(spam.stats.peak < 0.58, spam.stats.peak)
assert.ok(spam.maxSources <= 5, spam.maxSources)
assert.ok(spam.starts.length < 150, spam.starts.length)
max = Math.max(max, spam.stats.peak, transition.stats.peak)
spam.end()
// Hiding the tab midway through a crossfade must also release the old
// scene's remaining tail, or that scene returns briefly on foregrounding.
const hiddenCrossfade = mixer()
hiddenCrossfade.score.play('unlock')
hiddenCrossfade.advance(0.55)
hiddenCrossfade.score.scene('home', 3)
hiddenCrossfade.advance(0.11)
assert.equal(hiddenCrossfade.active, 2)
hiddenCrossfade.hidden(true)
hiddenCrossfade.advance(0.2)
assert.equal(hiddenCrossfade.active, 0)
hiddenCrossfade.hidden(false)
hiddenCrossfade.advance(0.2)
assert.equal(hiddenCrossfade.active, 1)
hiddenCrossfade.end()

const interrupted = mixer()
interrupted.score.play('unlock')
interrupted.advance(0.1)
interrupted.ctx.state = 'interrupted'
interrupted.advance(13)
assert.equal(interrupted.starts.length, 1)
interrupted.ctx.state = 'running'
interrupted.advance(5)
assert.ok(interrupted.starts.length <= 3)
interrupted.end()

const muted = mixer()
muted.score.set({ music: 1, effects: 0 })
muted.score.play('win')
muted.advance(0.2)
assert.equal(muted.starts.length, 1)
muted.score.set({ music: 0, effects: 0.5 })
muted.advance(0.3)
muted.reset()
muted.score.play('UR')
muted.advance(2.2)
assert.ok(Math.abs(muted.stats.peak - peaks.UR * 0.5) < 0.001)
muted.end()
const unavailable = {}
install(unavailable, setTimeout, clearTimeout)
const off = unavailable.Score.create()
off.scene('home', 1)
off.play('page')
off.dispose()
console.log(
  '离线混音通过。' +
    Math.floor(seconds) +
    ' 秒，' +
    hashes.size +
    ' 种配乐、' +
    cueIds.size +
    ' 种音效。最大采样峰值 ' +
    max.toFixed(3) +
    '（' +
    (20 * Math.log10(max)).toFixed(1) +
    ' dBFS），无削波。'
)
console.log('已测音量分离、抽卡时序、银螺音高、快速点击、换景、影片和后台暂停、恢复与释放。')
