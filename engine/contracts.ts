// Only a public battle snapshot crosses this boundary. The renderer never sees
// either draw pile, the random generator, progression, the store or grant APIs.
export const RENDERED_STAGES = 30
export type Element = '风' | '水' | '火' | '月' | '光'
export type Tribe = 'moth' | 'shell' | 'kite' | 'mirror' | 'knight' | 'dragon'
export type Phase = 'play' | 'round' | 'done'
export type Command = { type: 'pass' | 'next' } | { type: 'swap'; index:number } | { type:'play'; index:number; boost?:boolean }
export interface Card {
  readonly id: string
  readonly pair?: number
  readonly hero: number
  readonly name: string
  readonly kind: string
  readonly element: Element
  readonly attack: number
  readonly shield: number
  readonly heal: number
}
export interface Opponent {
  readonly id: number
  readonly name: string
  readonly chapter: number
  readonly boss: boolean
  readonly art: Tribe
  readonly element: Element
}
interface Side { readonly hp: number; readonly shield: number; readonly charge: number; readonly energy?: number }
export interface PublicBoard {
  readonly master?: boolean
  readonly light?: readonly string[]
  readonly phase: Phase
  readonly stage: Opponent
  readonly team: readonly number[]
  readonly reserve?: number
  readonly duet?: number
  readonly round: number
  readonly turn: number
  readonly hand: readonly Card[]
  readonly intent: Card | null
  readonly player: Side
  readonly enemy: Side
  readonly canSwap: boolean
  readonly canPass?: boolean
}
export interface Outcome {
  readonly lit?: readonly string[]
  readonly overkill?: number
  readonly energy?: number
  readonly spent?: boolean
  readonly power?: 0|1|2
  readonly damage: number
  readonly blocked: number
  readonly reflected: number
  readonly heal: number
  readonly tags: readonly string[]
}
export interface Impact {
  readonly type: 'clash'
  readonly player: Card
  readonly enemy: Card
  readonly preview: { readonly player: Outcome; readonly enemy: Outcome }
}
interface SideEffect {
  readonly type: 'swap' | 'round' | 'pass' | 'done' | 'next'
  readonly side?: 'enemy' | 'player'
  readonly text: string
}
export type Change = SideEffect | Impact
export interface Transition {
  readonly request: Command
  readonly from: PublicBoard
  readonly to: PublicBoard
  readonly events: readonly Change[]
  readonly clash?: Impact | undefined
}
// The timeline signals *presentation* only; progression has already been saved.
export interface Timing { strike(): void; end(): void }
export type Cancel = () => void
export interface DirectorPort {
  read(): PublicBoard | null
  dispatch(command: Command): readonly Change[]
  commit(board: PublicBoard): void
  error?(error: unknown): void
  animate(change: Transition, timing: Timing): Cancel | void
  strike(change: Transition): void
  resume(change: Transition): void
}
export interface Battlefield {
  readonly container: HTMLElement
  readonly party: HTMLElement
  readonly enemy: HTMLElement
  readonly intent: HTMLElement
}
export interface BattleScene {
  show(board: PublicBoard, host: Battlefield): void
  select(card: Card | null): void
  clash(event: Impact, fast: boolean, timing: Timing): Cancel | null
  suspend(): void
  dispose(): void
}
export interface SceneProvider {
  readonly version: string
  settle?(frame:object): object | undefined
  order?(board:PublicBoard, command:Command): boolean | undefined
  create(asset: (key: string) => string): BattleScene
  model(host: HTMLElement, src: string, ready: () => void, stageId?: number): Viewer
}
export type Pose = 'idle' | 'attack' | 'hurt'
export interface Viewer { play(pose: Pose): void; dispose(): void }
declare global {
  var StarportRules: ((op:string, data:object) => unknown) | undefined
  interface Window {
    StarBattle?: SceneProvider
    loadBattleGraphics?: () => void
  }
}
