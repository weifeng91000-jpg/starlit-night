// The real engines own their clocks, scene managers, meshes and game logic.
// Only their browser boundary is simulated, in isolated VM contexts.
import { buildSync } from 'esbuild'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const game = fileURLToPath(new URL('../../', import.meta.url))
export function bundle(entry, options = {}) {
  return buildSync({
    absWorkingDir: game,
    entryPoints: entry ? [entry] : [],
    platform: 'browser',
    write: false,
    bundle: true,
    target: 'es2020',
    legalComments: 'none',
    ...options,
  }).outputFiles[0].text
}
export async function fromAssets(path) {
  if (!/^assets\/[\w.-]+$/.test(path)) throw Error('Not a project asset')
  return new Response(readFileSync(game + path))
}
export const noop = () => {}
export const dim = (x, y, w, h) => ({ width: w, height: h, x, y, left: x, top: y, right: x + w, bottom: y + h })
export class Element {
  nodeType = 1
  parentNode = null
  children = []
  events = new Map()
  classes = new Set()
  classList = {
    add: (...keys) => keys.forEach((k) => this.classes.add(k)),
    remove: (...keys) => keys.forEach((k) => this.classes.delete(k)),
    contains: (k) => this.classes.has(k),
    toggle: (k, state) => (state ? this.classes.add(k) : this.classes.delete(k)),
  }
  style = { setProperty: noop, removeProperty: noop }
  props = new Map()
  attrs = {}
  constructor(tag = 'div', bounds = dim(0, 0, 980, 710)) {
    this.nodeName = this.tagName = tag.toUpperCase()
    this.bounds = bounds
  }
  addEventListener(k, fn, options) {
    if (!this.events.has(k)) this.events.set(k, new Set())
    this.events.get(k).add(fn)
    options?.signal?.addEventListener('abort', () => this.removeEventListener(k, fn))
  }
  removeEventListener(k, fn) {
    this.events.get(k)?.delete(fn)
  }
  count() {
    return [...this.events.values()].reduce((n, s) => n + s.size, 0)
  }
  get parentElement() {
    return this.parentNode
  }
  get clientWidth() {
    return this.bounds.width
  }
  get clientHeight() {
    return this.bounds.height
  }
  getBoundingClientRect() {
    return this.bounds
  }
  appendChild(el) {
    el.remove()
    el.parentNode = this
    this.children.push(el)
    return el
  }
  insertAdjacentElement(where, node) {
    this.parentNode.appendChild(node)
  }
  insertAdjacentHTML(where, html) {
    this.fallback = html
  }
  removeChild(el) {
    this.children.splice(this.children.indexOf(el), 1)
    el.parentNode = null
    return el
  }
  remove() {
    this.parentNode?.removeChild(this)
  }
  setAttribute(k, v) {
    this.attrs[k] = String(v)
  }
  removeAttribute(k) {
    delete this.attrs[k]
  }
  getAttribute(k) {
    return this.attrs[k]
  }
  querySelector(k) {
    if (k === '.ft-relic') return null
    if (!this.props.has(k)) this.props.set(k, this.appendChild(new Element()))
    return this.props.get(k)
  }
  querySelectorAll() {
    return []
  }
  get isConnected() {
    return !!this.toplevel || !!this.parentNode?.isConnected
  }
  canPlayType() {
    return ''
  }
}
export const root = (bounds) => Object.assign(new Element('div', bounds), { toplevel: true })

export function clock() {
  let now = 0,
    id = 0
  const frames = new Map(),
    timers = new Map(),
    observers = new Set()
  class ResizeObserver {
    observe() {
      observers.add(this)
    }
    disconnect() {
      observers.delete(this)
    }
  }
  const api = {
    Date: class extends Date {
      static now() {
        return 1_730_000_000_000 + now
      }
    },
    performance: { now: () => now },
    ResizeObserver,
    AbortController,
    matchMedia: () => ({ matches: false }),
    requestAnimationFrame: (cb) => {
      frames.set(++id, cb)
      return id
    },
    cancelAnimationFrame: (key) => frames.delete(key),
    setTimeout: (fn, ms = 0) => {
      timers.set(++id, { at: now + ms, fn })
      return id
    },
    clearTimeout: (key) => timers.delete(key),
  }
  function advance(ms = 1000 / 60) {
    now += ms
    for (const [key, t] of timers)
      if (t.at <= now) {
        timers.delete(key)
        t.fn()
      }
    const batch = [...frames.values()]
    frames.clear()
    for (const fn of batch) fn(now)
  }
  return { api, advance, frames, timers, observers }
}
