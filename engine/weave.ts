/** 将两套已解锁的战术合成四张。第四格始终是主套末牌，之后再处理信物或援护。 */
export const deckUnlocks = Object.freeze({ dawn: 0, cinder: 1, tide: 5, wing: 10, glass: 15, oath: 20, nova: 25 })
export const mixUnlock = 10
export type Mix = [string, string, string]
type Snapshot = { deck?: unknown; mix?: unknown; cleared?: unknown; startCleared?: unknown }

function unlocked(id: unknown, cleared: number): id is keyof typeof deckUnlocks {
  return (
    typeof id === 'string' &&
    Object.hasOwn(deckUnlocks, id) &&
    deckUnlocks[id as keyof typeof deckUnlocks] <= cleared
  )
}
function slot(index: unknown): index is number {
  return index === 0 || index === 1 || index === 2
}

/** keep 是主套留下的一张，omit 是副套不取的一张。下标均为 0、1、2。 */
export function makeMix(deck: unknown, keep: unknown, sub: unknown, omit: unknown, cleared: unknown): Mix | null {
  if (
    typeof cleared !== 'number' ||
    !Number.isSafeInteger(cleared) ||
    cleared < mixUnlock ||
    !unlocked(deck, cleared) ||
    !unlocked(sub, cleared) ||
    sub === deck ||
    !slot(keep) ||
    !slot(omit)
  )
    return null
  return [deck + keep, sub + (omit === 0 ? 1 : 0), sub + (omit === 2 ? 1 : 2)]
}

/** 各套中只能选择前三张。主牌在前、副牌升序，唯一顺序避免洗牌前靠重排改变起手。 */
export function mixInfo(deck: unknown, mix: unknown, cleared: unknown) {
  if (!Array.isArray(mix) || mix.length !== 3) return null
  const [a, b, c] = mix
  if (typeof a !== 'string' || typeof b !== 'string' || typeof c !== 'string') return null
  const sub = b.slice(0, -1),
    keep = Number(a.at(-1)),
    omit = 3 - Number(b.at(-1)) - Number(c.at(-1))
  const check = makeMix(deck, keep, sub, omit, cleared)
  return check && check[0] === a && check[1] === b && check[2] === c ? { sub, keep, omit } : null
}

/** 仅检查已设置的构筑。普通牌组省略 mix，不使用空数组或 null。 */
export function validMix(deck: unknown, mix: unknown, cleared: unknown): mix is Mix {
  return mixInfo(deck, mix, cleared) !== null
}

/** 旧档未使用构筑时，仍按原有快照规则校验。 */
export function sameMix(p: Snapshot, b: Snapshot): boolean {
  if (p.mix === undefined && b.mix === undefined) return true
  const { deck, cleared, mix } = p,
    copy = b.mix
  return (
    b.startCleared === cleared &&
    deck === b.deck &&
    validMix(deck, mix, cleared) &&
    validMix(deck, copy, cleared) &&
    mix.every((id, i) => copy[i] === id)
  )
}

/** 仅替换当前套组。调用方可用 {deck, mix, cleared} 做独立预览。 */
export function weaveCards<T>(
  deck: { id: string; cards: T[] } | undefined,
  snapshot: Snapshot | undefined,
  cards: Readonly<Record<string, T>>,
): T[] {
  const base = deck?.cards || []
  if (!snapshot || !deck || snapshot.deck !== deck.id || snapshot.mix === undefined) return base
  const { mix } = snapshot
  if (!validMix(deck.id, mix, snapshot.startCleared ?? snapshot.cleared)) return base
  const a = cards[mix[0]],
    b = cards[mix[1]],
    c = cards[mix[2]],
    last = base[3]
  if (!a || !b || !c || !last) return base
  return [a, b, c, last]
}
