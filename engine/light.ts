import type { Card, Element } from './contracts'

// 两边共用，效果仅取决于拍初信息与本拍准备阶段。灯规之间不读彼此结果。
const labels = { shield: '盾', attack: '攻', charge: '蓄势', reflect: '反伤上限' }
const rules = {
  bow: ['弦灯', '出自带蓄势的牌', 'shield', 2],
  tide: ['潮灯', '实际回复生命', 'charge', 2],
  edge: ['铃灯', '无盾牌迎战带盾牌', 'attack', 2],
  guard: ['壁灯', '牌面盾至少 3', 'reflect', 2],
  ember: ['续焰', '与自己上拍同元素', 'attack', 3],
  echo: ['照影', '跟出对手上拍的元素', 'shield', 3],
  moon: ['月灯', '本拍获得穿盾', 'shield', 2],
  star: ['流星', '消耗星能强化', 'attack', 2],
} as const
export type Light = keyof typeof rules
type Description = Readonly<{ name: string; text: string; tag: string }>
export const lights = Object.freeze(
  Object.fromEntries(
    Object.entries(rules).map(([id, [name, when, stat, n]]) => {
      const amount = labels[stat] + '+' + n
      return [id, Object.freeze({ name, text: when + '，' + amount, tag: name + ' ' + amount })]
    }),
  ) as Record<Light, Description>,
)
export function lamp(id: Light) {
  const [, ,stat,amount]=rules[id]
  return {id,stat,amount,tag:lights[id].tag}
}
export type Move = Card & { charge?: number; pierce?: boolean }
type Side = { last: Element | '' }
type Prepared = {
  attack: number
  shield: number
  charge: number
  heal: number
  reflect: number
  pierce: boolean
  tags?: string[] | null
  lit?: Light[]
}

export function validLights(value: unknown): value is Light[] {
  return (
    Array.isArray(value) &&
    value.length >= 1 &&
    value.length <= 2 &&
    new Set(value).size === value.length &&
    Array.from(value).every((v) => typeof v === 'string' && Object.hasOwn(lights, v))
  )
}
function lit(id: Light, me: Side, them: Side, move: Move, reply: Move, a: Prepared, spend: boolean): boolean {
  switch (id) {
    case 'bow':
      return !!move.charge
    case 'tide':
      return a.heal > 0
    case 'edge':
      return !move.shield && reply.shield > 0
    case 'guard':
      return move.shield >= 3
    case 'ember':
      return me.last === move.element
    case 'echo':
      return them.last === move.element
    case 'moon':
      return a.pierce
    case 'star':
      return spend
  }
}
export function illuminate(
  keys: readonly Light[],
  me: Side,
  them: Side,
  move: Move,
  reply: Move,
  a: Prepared,
  spend: boolean,
) {
  if (a.tags) a.lit = []
  for (const id of keys)
    if (lit(id, me, them, move, reply, a, spend)) {
      const rule = rules[id]
      a[rule[2]] += rule[3]
      a.tags?.push(lights[id].tag)
      a.lit?.push(id)
    }
}
// 选路前只看静态配方，尽量让双方都有能触发的牌。水、月连携也计入。
export function canLight(id: Light, mine: readonly Move[], rival: readonly Move[]): boolean {
  const colors = new Set(mine.map((c) => c.element))
  switch (id) {
    case 'bow':
      return mine.some((c) => c.charge)
    case 'tide':
      return mine.some((c) => c.heal > 0 || (c.element === '水' && colors.size > 1))
    case 'edge':
      return mine.some((c) => !c.shield) && rival.some((c) => c.shield)
    case 'guard':
      return mine.some((c) => c.shield >= 3)
    case 'ember':
      return colors.size < mine.length
    case 'echo':
      return rival.some((c) => colors.has(c.element))
    case 'moon':
      return mine.some((c) => c.pierce || (c.element === '月' && colors.size > 1))
    case 'star':
      return true
  }
}
