// Current offer only. Both arrays contain ten public skills plus earlier picks.
// Reuse the existing strong relation and potential() from expedition.js.
type Element = '火' | '水' | '风' | '月' | '光'
type Sign = { readonly element: Element }
export function draftIndex<T extends Sign>(
  offer: readonly T[],
  mine: readonly Sign[],
  theirs: readonly Sign[],
  strong: Readonly<Record<Element, readonly Element[]>>,
  potential: (card: T) => number
): number {
  const choice = globalThis.StarportRules?.('combat.draft',{
    offer:offer.map(c=>({element:c.element,power:potential(c)})),mine:mine.map(c=>c.element),theirs:theirs.map(c=>c.element)
  })
  if(typeof choice==='number')return choice
  const grade = (c: T, opposition: readonly Sign[]) => {
    let edge = 0
    for (const x of opposition) {
      if (strong[c.element].includes(x.element)) edge++
      else if (strong[x.element].includes(c.element)) edge--
    }
    return potential(c) + (3 * edge) / opposition.length
  }
  const replies = offer.length === 3 ? offer.map((c) => grade(c, mine)) : null
  let best = -Infinity,
    index = -1
  offer.forEach((c, i) => {
    const cost = replies ? Math.max(...replies.filter((_, j) => j !== i)) : 0
    const value = grade(c, theirs) - 0.7 * cost
    if (value > best) {
      best = value
      index = i
    }
  })
  return index
}
