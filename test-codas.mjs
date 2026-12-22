// node test-codas.mjs — drive the shipped lobby, night routes, save loader and video callbacks.
// A separate VM per reload keeps the real browser, its storage and the audio device untouched.
import assert from 'node:assert/strict'
import { readFileSync, statSync } from 'node:fs'
import { createContext, Script } from 'node:vm'

const saveKey = 'starnight.scarlet.3d.v1'
const names = ['', '紫弦', '璃歌', '绯雪']
const ids = [1, 2, 3]
const scripts = [
  'icons',
  'score',
  'archive',
  'campaign',
  'story',
  'scenes',
  'summon',
  'lobbyicons',
  'tryst',
  'afterhours-scenes',
  'afterhours',
  'lobby',
  'runtime',
  'main',
].map((name) => {
  const filename = name + '.js'
  return new Script(readFileSync(new URL(filename, import.meta.url), 'utf8'), { filename })
})
for (const id of ids) assert.ok(statSync(new URL('assets/after' + id + '.mp4', import.meta.url)).size > 0)
const counts = { loads: 0, plays: 0, writes: 0 }
class Element {
  nodes = new Map()
  events = new Map()
  data = new Set()
  dataset = {}
  style = { setProperty() {}, removeProperty() {} }
  classList = {
    add: (key) => this.data.add(key),
    contains: (key) => this.data.has(key),
    toggle: (key, value = !this.data.has(key)) => (value ? this.data.add(key) : this.data.delete(key)),
  }
  html = ''
  get innerHTML() {
    return this.html
  }
  set innerHTML(text) {
    this.html = text
    this.nodes.clear()
    this.firstChild = null
  }
  appendChild(el) {
    this.firstChild = el
  }
  setAttribute(k, v) {
    this[k] = v
  }
  querySelector(sel) {
    if (!this.nodes.has(sel)) this.nodes.set(sel, new Element())
    return this.nodes.get(sel)
  }
  querySelectorAll() {
    return []
  }
  contains() {
    return false
  }
  addEventListener(key, fn) {
    if (!this.events.has(key)) this.events.set(key, new Set())
    this.events.get(key).add(fn)
  }
  removeEventListener(key, fn) {
    assert.ok(this.events.get(key)?.delete(fn))
  }
  fire(key, e) {
    for (const fn of [...(this.events.get(key) || [])]) fn(e)
  }
  showModal() {
    this.open = true
  }
  close() {
    this.open = false
  }
}
function boot(raw, embedded = false) {
  counts.loads++
  const document = new Element(),
    app = document.querySelector('#app')
  document.body = new Element()
  document.createElement = () => new Element()
  const videos = [],
    audio = [],
    scenes = []
  let blocked = false,
    paused = false,
    actors = 0,
    settings
  const media = embedded
    ? Object.fromEntries(ids.map((id) => ['after' + id + '.mp4', 'blob:offline-after-' + id]))
    : {}
  const env = createContext({
    document,
    media,
    clearTimeout,
    setTimeout,
    localStorage: {
      getItem: (key) => (key === saveKey ? raw : null),
      setItem(key, value) {
        assert.equal(key, saveKey)
        raw = value
        counts.writes++
      },
    },
    Companion: {
      mount(_, options) {
        assert.ok(['home', 'read'].includes(options.scope))
        assert.equal(actors++, 0, 'two active portraits')
        return {
          say() {},
          dispose() {
            assert.equal(--actors, 0)
          },
        }
      },
    },
  })
  env.window = env
  const originalQuery = document.querySelector.bind(document)
  document.querySelector = (selector) => {
    if (selector !== 'video') return originalQuery(selector)
    const tag = app.innerHTML.match(/<video\b[^>]*>/)?.[0]
    if (!tag) return null
    if (!app.nodes.has('video')) {
      const video = {
        tag,
        muted: /\bmuted\b/.test(tag),
        controls: false,
        pauses: 0,
        play() {
          assert.ok(paused, 'background score must pause before video.play()')
          assert.equal(actors, 0)
          this.atPlay = raw
          videos.push(this)
          counts.plays++
          return blocked ? Promise.reject(Error('autoplay denied')) : Promise.resolve()
        },
        pause() {
          this.pauses++
        },
      }
      app.nodes.set('video', video)
    }
    return app.nodes.get('video')
  }
  for (const script of scripts.slice(0, -1)) script.runInContext(env)
  const score = env.Score.create()
  env.Score.create = () => ({
    play(key) {
      audio.push(key)
      score.play(key)
    },
    scene(mode, id, detail) {
      scenes.push([mode, id])
      score.scene(mode, id, detail)
    },
    set(value) {
      settings = { ...value }
      score.set(value)
    },
    pause(value) {
      paused = value
      score.pause(value)
    },
  })
  scripts.at(-1).runInContext(env)
  const G = env.G
  const state = () => JSON.parse(raw)
  const root = () => app.firstChild
  const sheet = () => root().querySelector('.ah-sheet').innerHTML
  const wins = () => audio.filter((x) => x === 'win').length
  function view(mode) {
    assert.equal(document.body.className, 'mode-' + mode)
    const soloHome = mode === 'home' && !app.querySelector('.port').classList.contains('is-ensemble')
    assert.equal(actors, Number(mode === 'afterhours' || soloHome))
    assert.equal(paused, mode === 'film')
    assert.equal(scenes.at(-1)[0], mode)
  }
  function button(target, dataset) {
    const b = { dataset, closest: (k) => (k === 'button' || k === 'button[data-ah]' ? b : null) }
    const event = { target: b }
    document.fire('click', event)
    target.onclick?.(event)
    target.fire('click', event)
  }
  function enter(id) {
    G.home()
    view('home')
    const port = app.querySelector('.port')
    if (id === 1) {
      button(port, { port: 'viewmode' })
      view('home')
    }
    button(port, { girl: String(id) })
    assert.match(port.querySelector('.port-night').innerHTML, /data-port="after"/)
    button(port, { port: 'after' })
    view('afterhours')
    assert.equal(+root().dataset.person, id)
    assert.deepEqual(scenes.at(-1), ['afterhours', id])
  }
  function click(ah, val = '') {
    view('afterhours')
    const diary = root().querySelector('.ah-diary')
    const html = diary.open ? diary.innerHTML : root().innerHTML + sheet()
    const tag = html
      .split('<button')
      .slice(1)
      .map((s) => s.split('>')[0])
      .find((s) => s.includes('data-ah="' + ah + '" data-val="' + val + '"'))
    assert.ok(tag && !tag.includes('disabled'), 'missing or disabled ' + ah + ' ' + val)
    button(root(), { ah, val: String(val) })
  }
  function choose(idx) {
    click('answer', idx)
    click('skip')
    assert.match(sheet(), /收录结局/)
    click('next')
  }
  function complete(id) {
    enter(id)
    click('skip')
    click('answer', 0)
    click('skip')
    // Solve each actual minigame without invoking the helper shortcut.
    for (const v of [null, [-1, -1], ['listen', 0, 2, 1, 0], [2]][id]) click('try', v)
    click('skip')
    assert.match(sheet(), /data-val="2" disabled/)
    const reader = root()
    choose(0)
    assert.equal(reader.events.get('click').size, 0, 'reader listener retained during film')
    view('film')
  }
  function checkVideo(id) {
    view('film')
    const video = videos.at(-1)
    const expected = media['after' + id + '.mp4'] || 'assets/after' + id + '.mp4'
    assert.equal(document.querySelector('video'), video)
    assert.ok(video.tag.includes('src="' + expected + '"'))
    assert.ok(video.tag.includes(names[id] + ' · 夜游尾声'))
    assert.match(video.tag, /playsinline/)
    assert.equal(video.volume, settings.effects)
    assert.equal(video.muted, !settings.enabled)
    assert.ok(app.innerHTML.includes('onclick="G.back()"') && app.innerHTML.includes('跳过短片'))
    assert.equal(video.pauses, 0)
    return video
  }
  function leaveVideo(how, destination) {
    const v = videos.at(-1),
      { onended, onerror } = v
    if (how === 'skip') G.back()
    else if (how === 'home') G.home()
    else if (how === 'error') onerror()
    else onended()
    view(destination)
    assert.equal(v.pauses, 1)
    assert.equal(v.onended, null)
    assert.equal(v.onerror, null)
    assert.equal(document.querySelector('video'), null)
    const snapshot = raw
    // A late event from a removed media element must never run the callback again.
    onended()
    onerror()
    view(destination)
    assert.equal(raw, snapshot)
    return onended
  }
  function gallery(id, unlocked) {
    G.memories(id)
    view('mem')
    assert.equal(app.innerHTML.includes('G.memCoda(' + id + ')'), unlocked)
    if (!unlocked) {
      const n = videos.length,
        before = raw
      G.memCoda(id)
      view('mem')
      assert.equal(videos.length, n)
      assert.equal(raw, before)
    }
  }
  function validate() {
    const snap = state()
    const packed = env.Archive.pack(snap)
    assert.deepEqual(JSON.parse(JSON.stringify(env.Archive.read(packed).state)), snap)
  }
  view('home')
  return {
    G,
    app,
    click,
    enter,
    complete,
    choose,
    checkVideo,
    leaveVideo,
    gallery,
    sheet,
    state,
    wins,
    videos,
    audio,
    view,
    validate,
    stored: () => raw,
    deny: (value) => (blocked = value),
  }
}

// Keep a single save across all three heroines, including a partially completed second run.
const g = boot()
for (const id of ids) g.gallery(id, false)
for (const id of ids) {
  const before = g.videos.length,
    won = g.wins()
  g.complete(id)
  const v = g.checkVideo(id)
  assert.equal(g.videos.length, before + 1)
  assert.equal(g.wins(), won + 1)
  assert.equal(v.atPlay, g.stored(), 'cinema flag and gift must be saved before playback')
  assert.deepEqual(g.state().cinema, ids.slice(0, id))
  const saved = g.state(),
    slot = saved.afterhours[id]
  assert.equal(slot.run.done, true)
  assert.equal(slot.latest, 0)
  assert.deepEqual(Object.keys(slot.album), ['0'])
  assert.equal(saved.bonds[id], 6)
  if (id === 2) {
    assert.deepEqual(
      g.audio.filter((c) => c.startsWith('tide')),
      ['tideDemo0', 'tide0', 'tide2', 'tide1', 'tide0', 'tideStop']
    )
  }
  const stale = g.leaveVideo(['', 'end', 'skip', 'error'][id], 'afterhours')
  assert.match(g.sheet(), /首次收录　好感 \+6/)
  assert.deepEqual(g.state(), saved)
  g.enter(id)
  assert.match(g.sheet(), /已收藏/)
  assert.doesNotMatch(g.sheet(), /首次收录/)
  for (const idx of [0, 1, 2, 1]) {
    const n = Object.keys(g.state().afterhours[id].album).length
    g.click('fork')
    g.choose(idx)
    g.view('afterhours')
    assert.equal(g.videos.length, before + 1)
    const total = Math.max(n, idx + 1)
    assert.equal(g.state().bonds[id], total * 6)
    assert.equal(g.wins(), won + total)
  }
  // Diary replay starts with the previous choices, then returns to the same summary.
  const collected = g.stored()
  g.click('album')
  g.click('watch', 0)
  g.click('skip')
  g.click('skip')
  g.click('next')
  assert.match(g.sheet(), /已收藏/)
  assert.equal(g.stored(), collected)
  assert.deepEqual(g.state().pool, saved.pool)
  assert.deepEqual(g.state().cinema, saved.cinema)
  g.click('restart')
  g.click('next')
  const partial = g.stored()
  g.gallery(id, true)
  g.G.memCoda(id)
  g.checkVideo(id)
  stale()
  g.view('film')
  g.leaveVideo(id === 1 ? 'skip' : 'end', 'mem')
  assert.equal(g.stored(), partial)
  for (const idx of [0, 1, 2]) {
    assert.ok(g.app.innerHTML.includes('G.afterhours(' + id + ',' + idx + ')'))
    g.G.afterhours(id, idx)
    assert.match(g.sheet(), /收藏重温/)
    g.click('skip')
    g.click('next')
    g.view('mem')
    assert.equal(g.stored(), partial)
  }
  assert.equal(g.wins(), won + 3)
  assert.equal(g.videos.length, before + 2)
  g.enter(id)
  assert.equal(g.state().afterhours[id].run.line, 1)
  g.validate()
  if (id < 3) g.gallery(id + 1, false)
}
assert.deepEqual(g.state().bonds, { 1: 18, 2: 18, 3: 18 })
assert.deepEqual(g.state().cinema, [1, 2, 3])
assert.equal(g.wins(), 9)
assert.equal(g.videos.length, 6)

// A hard reload loses the pending media element. Saved rewards and the once-per-person
// autoplay decision must survive. Standalone distributions also resolve embedded assets.
for (const id of ids) {
  const first = boot(undefined, true)
  first.complete(id)
  const snapshot = first.checkVideo(id).atPlay
  first.leaveVideo('home', 'home')
  first.enter(id)
  assert.equal(first.videos.length, 1)
  assert.equal(first.wins(), 1)
  assert.deepEqual(first.state(), JSON.parse(snapshot))
  const fresh = boot(snapshot, true)
  fresh.enter(id)
  assert.match(fresh.sheet(), /已收藏/)
  assert.deepEqual(fresh.state(), JSON.parse(snapshot))
  assert.equal(fresh.videos.length, 0)
  assert.equal(fresh.wins(), 0)
  fresh.gallery(id, true)
  fresh.G.memCoda(id)
  fresh.checkVideo(id)
  fresh.leaveVideo('home', 'home')
  fresh.enter(id)
  assert.equal(fresh.videos.length, 1)
  assert.equal(fresh.wins(), 0)
  assert.deepEqual(fresh.state(), JSON.parse(snapshot))
  fresh.validate()
}

// Denied autoplay should expose controls. A delayed rejection must not modify a later film.
const seed = g.state()
delete seed.afterhours
delete seed.cinema
seed.bonds = {}
seed.music = false
seed.sound = { music: 0.85, effects: 0.21 }
const silent = boot(JSON.stringify(seed))
silent.deny(true)
silent.complete(2)
const clip = silent.checkVideo(2)
assert.equal(clip.muted, true)
assert.equal(clip.volume, 0.21)
assert.deepEqual(silent.audio, [])
await Promise.resolve()
assert.equal(clip.controls, true)
silent.G.audio()
assert.equal(clip.muted, false)
silent.G.audio()
assert.equal(clip.muted, true)
silent.leaveVideo('skip', 'afterhours')
silent.gallery(2, true)
silent.G.memCoda(2)
const detached = silent.checkVideo(2)
silent.leaveVideo('skip', 'mem')
silent.deny(false)
silent.G.memCoda(2)
const active = silent.checkVideo(2)
await Promise.resolve()
assert.equal(detached.controls, false)
assert.equal(active.controls, false)
silent.leaveVideo('error', 'mem')
assert.equal(silent.wins(), 0)
assert.equal(silent.state().bonds[2], 6)
assert.equal(silent.state().sound.music, 0.85)
assert.equal(silent.state().sound.effects, 0.21)
silent.validate()

// Older saves can already have a keepsake without the later cinema field. A cinema
// record by itself never grants replay access to another heroine's missing keepsake.
const old = silent.state()
delete old.cinema
const legacy = boot(JSON.stringify(old))
legacy.gallery(2, true)
legacy.G.memCoda(2)
legacy.checkVideo(2)
legacy.leaveVideo('end', 'mem')
assert.deepEqual(legacy.state(), old)
old.cinema = [1, 3]
const locked = boot(JSON.stringify(old))
for (const id of [1, 3]) {
  locked.gallery(id, false)
  locked.G.afterhours(id, 0)
  assert.match(locked.app.firstChild.innerHTML, /未收录/)
  locked.app.firstChild.querySelector('button').onclick()
  locked.view('mem')
}
assert.equal(locked.videos.length, 0)
assert.deepEqual(locked.state(), old)
console.log(
  'Coda integration OK:',
  counts,
  '3 heroines, 9 gifts, autoplay, skips, errors, reloads and read-only replays'
)
