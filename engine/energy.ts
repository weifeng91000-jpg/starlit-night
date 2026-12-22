import type { Element } from './contracts'

/** Only campaign v2 carries star energy. Tutorials, prescribed puzzle boards
 * and resumable v1 matches retain their original deck and resolution order. */
export const ENERGY_MAX = 3
const unlock = 4
type Bonus = Readonly<{
  label: string; attack?: number; shield?: number; heal?: number
  pierce?: true; charge?: number; reflect?: number
}>
const effects: Record<Element,readonly [Bonus,Bonus]> = {
  月: [{label:'攻 +2，穿盾',attack:2,pierce:true}, {label:'攻 +1',attack:1}],
  火: [{label:'攻 +4',attack:4}, {label:'攻 +2',attack:2}],
  水: [{label:'治疗 3，溢出转盾',heal:3}, {label:'治疗 2，溢出转盾',heal:2}],
  风: [{label:'攻 +2，蓄势 +2',attack:2,charge:2}, {label:'攻 +1，蓄势 +1',attack:1,charge:1}],
  光: [{label:'盾 +3，反伤上限 +2',shield:3,reflect:2}, {label:'盾 +2，反伤上限 +1',shield:2,reflect:1}],
}
for(const pair of Object.values(effects)){
  pair.forEach(Object.freeze)
  Object.freeze(pair)
}
Object.freeze(effects)
function after(current:number, spend:boolean, link:boolean) {
  return Math.min(ENERGY_MAX, current - (spend?ENERGY_MAX:0) + (link?2:1))
}
function effect(element:Element, reduced:boolean):Bonus {
  return effects[element][reduced ? 1 : 0]
}
// Carry-over value only has meaning while at least one future turn is possible.
export function energyValue(ours:number|undefined, theirs:number|undefined, player:boolean) {
  return ours===undefined || theirs===undefined ? 0 : (ours-theirs)*(player?1.4:.85)
}
// Histories can contain a pass after any play. The legal interval is 0,
// then 1, then 2–3. A full charge may first be spent on the third play.
export function validEnergy(value:number, plays:number) {
  return Number.isInteger(value) && value >= (plays<=2?plays:1) && value <= (plays<2?plays:ENERGY_MAX)
}
export const energy = Object.freeze({ max:ENERGY_MAX, unlock, after, effect })
