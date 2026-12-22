import type { Card } from './contracts'

// Source portraits keep their native aspect ratio. Coordinates are face centres
// measured on the eight vertical card masters. The art crop is CSS-only, shared
// between the party fan and all battle sizes.
const centres:readonly (readonly [number,number])[] = [
  [50,9], [48,8.6],[48.3,8.7],[51.4,9.2],[48.3,9.4],
  [49.1,8.8],[48.8,8.5],[48.6,8.8],[50.8,9.3],
]
function focus(hero:number):string {
  const [x,y] = centres[hero] || [50,9]
  return `--fx:${x}%;--fy:${y}%`
}

interface Ability extends Card {
  readonly pierce?:boolean
  readonly burst?:number
  readonly hunt?:number
  readonly finish?:number
  readonly riposte?:number
  readonly charge?:number
  readonly reflect?:number
}
// The badge is a cue. Multiple effects are fully enumerated in the preview.
function cue(c:Ability):string {
  if(c.pair) return '合奏'
  if(c.burst) return '爆+'+c.burst
  if(c.hunt) return '追+'+c.hunt
  if(c.finish) return '终+'+c.finish
  if(c.riposte) return '破+'+c.riposte
  if(c.charge) return '蓄+'+c.charge
  if(c.reflect) return '反'+c.reflect
  if(c.pierce) return '穿盾'
  if(c.heal) return '回复'
  if(c.shield) return '守势'
  return '直击'
}

// Compose the same portrait around its move. The icon remains the primary
// cue for a particular card, and the text badges still describe the rules.
function pose(c:Ability) {
  if (c.kind === '绝技' || c.kind === '结契') return 'crest'
  if (c.hunt || c.finish || c.burst || c.riposte) return 'pursue'
  if (c.charge) return 'windup'
  if (c.pierce) return 'pierce'
  if (c.heal) return 'restore'
  if (c.reflect || c.shield) return 'ward'
  return 'strike'
}
function art(c:Card): string {
  if(c.kind==='合奏'&&/^pair(?:12|13|23)$/.test(c.id))return c.id+'.webp'
  if (c.kind === '战术') return 'spell-' + c.id + '.webp'
  if (c.hero && /^(?:h[1-8][1-5]|s[1-3][evab])$/.test(c.id)) return 'sigil-' + c.id + '.webp'
  return ''
}
// A keepsake is framed by the hand renderer. In the arena the original
// transparent stone is used on its own so the animation owns the ring.
export function symbolKey(c:Card & {readonly venue?:number}): string {
  if (c.kind === '信物' && c.venue) return 'relic' + c.venue
  return art(c).slice(0, -5)
}
export const cardface = Object.freeze({ art, cue, focus, pose })

