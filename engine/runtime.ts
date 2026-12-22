import { director } from './director'
import { compass } from './compass'
import { whisper } from './whisper'
import { travel } from './travel'
import { returning } from './returning'
import { playbook } from './playbook'
import { sparringView } from './sparring'
import { rewind } from './rewind'
import { markWarning, colorOptions } from './mark-warning'
import { cardface } from './cardface'
import { flourish } from './flourish'
import { atelier } from './atelier'
import { chronicle } from './chronicle'
import { council } from './council'
import { watches } from './watches'
import { duels } from './duels'
import { quay } from './quay'
import { chorus } from './chorus'
import { compare } from './compare'
import { islands } from './islands'
import { trophies } from './trophies'
import { legends } from './legends'
import { folio } from './folio'
import { journal } from './journal'
import { progression } from './progression'
import { RENDERED_STAGES } from './contracts'
import type { BattleScene, Battlefield, Card, Impact, Pose, PublicBoard, Timing, Viewer } from './contracts'

let loading: Promise<void> | undefined
function preload(): Promise<void> {
  if (window.StarBattle) return Promise.resolve()
  if (loading) return loading
  loading = new Promise<void>((finish, fail) => {
    // The standalone build keeps the graphics bundle in a callable wrapper.
    // When served from a folder, defer its network and parse cost too.
    if (window.loadBattleGraphics) {
      window.loadBattleGraphics()
      delete window.loadBattleGraphics
      finish()
      return
    }
    const script = document.createElement('script')
    script.src = 'arena.js'
    script.onload = () => { script.remove(); finish() }
    script.onerror = () => { script.remove(); fail(new Error('没有找到离线战场模块')) }
    document.head.appendChild(script)
  }).then(() => {
    if (!window.StarBattle) throw new Error('战场未能启动')
  }).catch(error => {
    loading = undefined
    throw error
  })
  return loading
}
function theatre(asset: (key: string) => string): BattleScene {
  let scene: BattleScene | undefined
  let wanted: { board: PublicBoard; host: Battlefield } | undefined
  let selected: Card | null = null
  let closed = false, waiting = false, failed = false
  function release() {
    const old = scene
    scene = undefined
    try { old?.dispose() } catch (error) { console.warn('战场资源释放失败', error) }
  }
  const disable = (error: unknown) => {
    failed = true
    release()
    console.warn('已启用轻量战场', error)
  }
  function present() {
    if (!scene || !wanted || closed) return
    scene.show(wanted.board, wanted.host)
    if (wanted && !closed) scene.select(selected)
  }
  return {
    show(board, host) {
      if (closed || failed || typeof document?.createElement !== 'function') return
      wanted = { board, host }
      selected = null
      if (scene) {
        try { present() } catch (error) { disable(error) }
      } else if (!waiting) {
        waiting = true
        preload().then(() => {
          waiting = false
          if (!wanted || closed) return
          scene = window.StarBattle!.create(asset)
          if (closed || !wanted) return release()
          present()
        }).catch(disable)
      }
    },
    select(card) {
      if (!wanted || closed || failed) return
      selected = card
      try { scene?.select(card) } catch (error) { disable(error) }
    },
    clash(event: Impact, fast: boolean, timing: Timing) {
      if (!scene || !wanted || closed || failed) return null
      try { return scene.clash(event, fast, timing) }
      catch (error) { disable(error); return null }
    },
    suspend() {
      wanted = undefined
      selected = null
      try { scene?.suspend() } catch (error) { disable(error) }
    },
    dispose() {
      if (closed) return
      closed = true
      wanted = undefined
      selected = null
      release()
    },
  }
}
// A stand-alone model viewer shares the graphics module but has no gameplay
// port. Inspecting or clicking a foe cannot move the paused encounter.
function actor(asset: (key: string) => string) {
  return {
    mount(host: HTMLElement, stageId: number, ready: () => void): Viewer | null {
      if (!Number.isInteger(stageId) || stageId < 1 || stageId > RENDERED_STAGES) return null
      let current: Viewer | null = null, closed = false, action: Pose = 'idle'
      preload().then(() => {
        if (closed || !host.isConnected) return
        current = window.StarBattle!.model(host, asset('foe' + stageId + '.webp'), () => { if (!closed) ready() },stageId)
        if (closed) current.dispose()
        else current.play(action)
      }).catch(error => console.warn('图鉴切换为静态插图', error))
      return {
        play(pose) {
          if (closed) return
          action = pose
          current?.play(pose)
        },
        dispose() {
          if (closed) return
          closed = true
          current?.dispose()
          current = null
        },
      }
    },
  }
}
Object.assign(window, { StarRuntime: Object.freeze({ director, theatre, actor, folio, journal, progression, cardface, flourish, trophies, legends, atelier, chronicle, council, islands, watches, duels, chorus, compare, compass, travel, whisper, quay, returning, playbook, sparringView, rewind, markWarning, colorOptions }) })

