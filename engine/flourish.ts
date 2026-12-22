import type { Card } from './contracts'

/** Renders only a resolved public move. This layer never starts a timer,
 * reads the opponent's hand, or advances a turn. The stage can discard it
 * at any point, including entry into the next match. */
interface Plates {
  name:(id:number)=>string
  picture:(id:number)=>string
  asset:(file:string)=>string
  tint:(id:number)=>string
}
function rose(){
  // An engraved compass floats behind the bow, wand or spear. Its cardinal
  // points turn with the glint. All circles share the same 512px pivot.
  const spoke=(angle:number,long:boolean)=>`<path transform="rotate(${angle})" d="M0 -${long?250:210}L6 -186L0 -172L-6 -186ZM0 -169V-143"/>`
  return `<svg class="bf-ring" viewBox="-256 -256 512 512" fill="none" stroke="currentColor" stroke-width="1.65">
    <circle r="186"/><circle r="199" stroke-dasharray="2 7"/><circle r="147"/>
    <circle r="135" stroke-dasharray="80 26" stroke-width="4"/>
    ${Array.from({length:16},(_,i)=>spoke(i*22.5,i%4===0)).join('')}
    <path d="M0 -168 145 84 -145 84ZM0 168 145 -84 -145 -84Z"/>
  </svg>`
}
export function flourish(card:Card,lead:number|undefined,p:Plates){
  const duet=!!card.pair && !!lead
  if(!duet && (!card.hero || card.kind!=='绝技'))return ''
  const a=duet?lead!:card.hero
  const b=duet?(card.pair!%10===a?Math.trunc(card.pair!/10):card.pair!%10):a
  const role=duet?p.name(a)+'　×　'+p.name(b):p.name(a)+'　·　绝技'
  const seal=duet?'pair'+card.pair:'arm'+a
  const avatar=(id:number,pos:string)=>`<span class="bf-face bf-${pos}">${p.picture(id)}</span>`
  return `<div class="bf-screen ${duet?'bf-duet':'bf-ace'}" data-hero="${a}" aria-hidden="true" style="--ink:${p.tint(a)};--ink2:${p.tint(b)};--twist:${[0,-12,28,37,19,0,24,24,26][a]}deg">
    <div class="bf-band">
      <div class="bf-scene">
        ${avatar(a,'first')}${duet?avatar(b,'last'):''}
        <i class="bf-glint"></i>
        <div class="bf-signet">${rose()}<img class="bf-weapon" src="${p.asset(seal+'.webp')}" alt=""></div>
        <div class="bf-tale"><small>${role}</small><strong>${card.name}</strong></div>
        <i class="bf-edge"></i>
      </div>
    </div>
  </div>`
}

