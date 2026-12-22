/** Local mirror duels. Nothing here owns account progress, grants or a campaign battle. */
import type { Card, Change, Command, Element, Opponent } from './contracts'
import { makeMix, type Mix } from './weave'
import { TURNS } from './round'
import { skillKey } from './homeward'
import { drawTable, type Selection, type Choose } from './draft'

export type Tier = 'spar' | 'crown' | 'draft'
type Gear = { team: number[]; deck: string; cleared: number; mix?: Mix; tactics?: Record<number, string> }
type Profile = { campaign: Gear; pool: { owned: number[] } }
export type Ticket = Gear & { version: 1; captain: number; tier: Tier; seed: number; log: string; pool?:number; picks?:string }
type Foe = Opponent &
  Gear & {
    captain: number
    tier: Tier
    title: string
    style: string
    tip: string
    rule: string
    cards: readonly Card[]
    elements: readonly Element[]
  }
type Battle = { version: 5; phase: string; winner: string | null; selection?:Selection }
type Run = { battle: Battle; ticket: Ticket }
interface Engine {
  heroes: Record<number, { name: string; element: Element }>
  roster(p: Gear): Card[]
  equipDeck(p: Gear, deck: string, mix?: Mix): boolean
  equip(st: Profile, id: number, key: string): boolean
  pool: readonly Card[]
  choose: Choose
  validTeam(team:number[],owned:number[]):boolean
  launch(st: Profile, s: Foe, seed: number, selection?:Selection): Battle | null
  act(b: Battle, command: Command): Change[]
}

// 队长、搭档、称号、风格、公开提示及两套配装。冠军只用玩家可构筑的牌。
type Matchup = readonly [partner: number, deck: string, title: string, tip: string]
type Champion = readonly [...Matchup, keep: number, sub: string, omit: number, skills?: Record<number, string>]
type Pair = readonly [captain: number, style: string, spar: Matchup, crown: Champion]
const pairs: readonly Pair[] = [
  [
    1,
    '连携',
    [2, 'dawn', '弦月听潮', '璃歌回复后，下一支月箭很容易穿盾。'],
    [7, 'wing', '夜莺引弦', '第一拍别被打伤，防住追击再用光压制风、月。', 1, 'glass', 0, { 1: 'echo' }],
  ],
  [
    2,
    '续航',
    [5, 'tide', '浪中红莲', '掌心火印会蓄势。留一张月牌，兼顾水和火。'],
    [8, 'tide', '珠光长垒', '银螺与重盾都能挡伤，轮换月牌绕开防线。', 2, 'nova', 0, { 2: 'vow' }],
  ],
  [
    3,
    '强攻',
    [8, 'dawn', '白羽长锋', '遇到破阵招式，先试试纯攻或回复。'],
    [4, 'oath', '樱火落星', '枪刃专破护盾，龙星擅长终击。第三拍就设法收局。', 1, 'nova', 2, { 3: 'echo' }],
  ],
  [
    4,
    '蓄势',
    [1, 'cinder', '坠星弓火', '紫弦拉弓后，焰姬的火连携会带上蓄势。'],
    [6, 'nova', '镜中赤龙', '月镜反伤、火术蓄势。把穿盾留给瑶光。', 2, 'oath', 1],
  ],
  [
    5,
    '蓄势',
    [3, 'cinder', '点火惊铃', '踏枝也能蓄势，下一张火牌才是重头戏。'],
    [8, 'oath', '圣火双印', '水克火也克光。预留回复，扛住莲火与终击。', 0, 'nova', 0],
  ],
  [
    6,
    '反击',
    [5, 'tide', '镜中红莲', '用穿盾避开镜面反伤，把水牌留给绛雪。'],
    [2, 'glass', '折光潮音', '水月交替时，试试风牌抢攻。遇镜盾再接月。', 2, 'wing', 1, { 2: 'vow' }],
  ],
  [
    7,
    '追击',
    [4, 'wing', '疾风赤翼', '开局护住生命，能拖慢夜莺的追击。'],
    [2, 'wing', '雨夜逐影', '飞刃穿盾之后要尽快回复。别让她连续追击。', 0, 'glass', 0, { 2: 'echo' }],
  ],
  [
    8,
    '守势',
    [6, 'dawn', '长夜银盾', '以水攻光、以光攻月。留意格挡反伤。'],
    [7, 'nova', '风前剑垒', '火克风、光。留住一张火牌等她架盾或追击。', 0, 'glass', 0],
  ],
]
// 独立编号只用于对手查找与公开复盘，不追加到主线。每局至多四拍和一次换牌，局间再加两次继续。
const offset = 30,
  limit = 3 * (TURNS + 1) + 2
export function rivalId(id: number) {
  return Number.isInteger(id) && id > offset && id <= offset + pairs.length
}
const keys = 'version captain tier seed log cleared team deck mix tactics'.split(' ')
const draftKeys='version captain tier seed log cleared team deck pool picks'.split(' ')
const object = (v: unknown) => v && typeof v === 'object' && !Array.isArray(v)
const integer = (v: number, lo: number, hi: number) => Number.isInteger(v) && v >= lo && v <= hi
function copy(t: Ticket): Ticket {
  return {
    ...t,
    team: t.team.slice(),
    ...(t.mix ? { mix: [...t.mix] as Mix } : {}),
    ...(t.tactics ? { tactics: { ...t.tactics } } : {}),
  }
}
function encode(a: Command) {
  if (a.type === 'play') return (a.boost ? 'ABCDEF' : '123456')[a.index]!
  if (a.type === 'swap') return 'abcdef'[a.index]!
  return a.type === 'next' ? '+' : '-'
}
function decode(c: string): Command {
  if (c === '+') return { type: 'next' }
  if (c === '-') return { type: 'pass' }
  if ('abcdef'.includes(c)) return { type: 'swap', index: 'abcdef'.indexOf(c) }
  const i = '123456ABCDEF'.indexOf(c)
  return { type: 'play', index: i % 6, boost: i >= 6 }
}

export function createRival(g: Engine) {
  const rule = '双方零盾开局，双归零同盾比溢伤。保留专属和构筑，信物、援护及等级盾暂不生效。'
  const draftRule = '双方各带 10 张基础角色牌，轮流先选，各取 4 张战术。零盾开局，不带专属和其他配装。'
  const tactics = new Map(g.pool.map(c=>[c.id,c]))
  function make(tier: Tier) {
    return Object.freeze(
      pairs.map(([a, style, basic, champion]): Foe => {
        const [b, deck, title, tip] = tier === 'spar' ? basic : champion
        const hero = g.heroes[a]!,
          element = hero.element
        const p: Gear = { team: [a, b], deck, cleared: 30 }
        if (tier === 'crown') {
          const [, , , , keep, sub, omit, skills] = champion
          p.mix = makeMix(deck, keep, sub, omit, 30)!
          if (skills) p.tactics = Object.freeze({ ...skills })
        }
        const cards = tier==='draft'?g.roster(p).slice(0,10):g.roster(p)
        Object.freeze(p.team)
        if (p.mix) Object.freeze(p.mix)
        return Object.freeze({
          ...p,
          id: offset + a,
          captain: a,
          tier,
          name: hero.name,
          title,
          style,
          tip:tier==='draft'&&a===2?'水和光能轮换加盾。考虑抢穿盾牌，或用月、火拆开防线。':tip,
          rule:tier==='draft'?draftRule:rule,
          chapter: { 火: 1, 水: 2, 风: 3, 月: 4, 光: 5 }[element],
          boss: false,
          art: 'mirror',
          element,
          cards: Object.freeze(cards),
          elements: Object.freeze([...new Set(cards.map((c) => c.element))]),
        })
      }),
    )
  }
  const spar = make('spar'),
    crown = make('crown'),
    draft = make('draft')
  function list(tier: Tier = 'spar') {
    return tier === 'spar' ? spar : tier === 'crown' ? crown : tier === 'draft'?draft:[]
  }
  function stage(id: number, tier: Tier, selection?:Selection) {
    const foe=list(tier)[id - offset - 1]
    if(!foe||tier!=='draft'||!selection)return foe
    if(!Array.isArray(selection.enemy))return undefined
    const extra=selection.enemy.map(k=>tactics.get(k)!)
    if(extra.length!==4||new Set(extra).size!==4||extra.some(c=>!c))return undefined
    const cards=Object.freeze(foe.cards.concat(extra))
    return Object.freeze({...foe,cards,elements:Object.freeze([...new Set(cards.map(c=>c.element))])})
  }
  function act(run: Run, a: Command) {
    if (!run?.battle || run.ticket.log.length >= limit) return []
    const events = g.act(run.battle, a)
    if (events.length) run.ticket.log += encode(a)
    return events
  }
  function legal(st:Profile,t:Ticket) {
    return !(
      !object(t) || Object.keys(t).some(k=>!(t.tier==='draft'?draftKeys:keys).includes(k)) ||
      t.version !== 1 ||
      !integer(t.captain, 1, pairs.length) ||
      !['spar', 'crown','draft'].includes(t.tier) ||
      !integer(t.seed, 0, 0xffffffff) ||
      typeof t.log !== 'string' ||
      t.log.length > limit ||
      /[^1-6a-fA-F+\-]/.test(t.log) ||
      !integer(st?.campaign?.cleared, 0, 30) ||
      !integer(t.cleared, 0, st.campaign.cleared) ||
      !Array.isArray(st.pool?.owned) ||
      !g.validTeam(t.team,st.pool.owned)
    )
  }
  function table(st:Profile,t:Ticket,next?:number) {
    if(!legal(st,t)||t.tier!=='draft'||!integer(t.pool!,0,0xffffffff)||t.deck!=='dawn'||
       (next!==undefined&&t.log.length))return null
    const us=g.roster({deck:'dawn',team:t.team,cleared:t.cleared}).slice(0,10)
    const them=draft[t.captain-1]!.cards.slice()
    return drawTable(g.pool,g.choose,t.pool!,us,them,t.picks!,next)
  }
  function restore(st: Profile, t: Ticket): Run | null {
    if(!legal(st,t))return null
    const selection=t.tier==='draft'?table(st,t)?.table.selection:undefined
    if(t.tier==='draft'&&!selection)return null
    // 开局与续玩都从独立配置重建。保留当前账户的解锁凭证，不写回远征阵容和战斗。
    const p: Gear = { team: t.team.slice(), cleared: t.cleared, deck: t.deck }
    const local = { ...st, campaign: p }
    if (!g.equipDeck(p, t.deck, t.mix)) return null
    if (t.tactics !== undefined) {
      if (!object(t.tactics) || !Object.keys(t.tactics).length) return null
      for (const [id, key] of Object.entries(t.tactics)) {
        if (
          String(+id) !== id ||
          !p.team.includes(+id) ||
          !skillKey(key) ||
          !g.equip(local, +id, key)
        )
          return null
      }
    }
    const battle = g.launch(local, list(t.tier)[t.captain - 1]!, t.seed, selection)
    if (!battle) return null
    const run = { battle, ticket: copy({ ...t, log: '' }) }
    for (const c of t.log) if (!act(run, decode(c)).length) return null
    return run
  }
  function open(st: Profile, captain: number, tier: Tier = 'spar', seed = Math.floor(Math.random() * 0x100000000)) {
    const p = st?.campaign
    if (!Array.isArray(p?.team) || p.team.length !== 2) return null
    const t: Ticket = { version: 1, captain, tier, seed, cleared: p.cleared, team: p.team, deck: p.deck, log: '' }
    if (p.mix) t.mix = p.mix
    for (const id of p.team) if (p.tactics?.[id]) (t.tactics ??= {})[id] = p.tactics[id]!
    return restore(st, t)
  }
  return Object.freeze({ list, stage, rule, draftRule, table, open, act, save: (run: Run) => copy(run.ticket), restore, limit })
}
