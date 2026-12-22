import type { Card, Element } from './contracts'
import { duetEffect } from './duet'

type Move = Card & {pierce?:boolean; charge?:number}
type Book = {cleared:number; team:readonly number[]; deck:string; seals?:readonly number[]; battle?:unknown}
type Stage = {id:number; cards:readonly Card[]; master?:boolean; tier?:string; light?:unknown}
type Effect = {heal?:number; charge?:number; pierce?:boolean; shield?:number}
interface Rules {
  marks:{goal(n:number):{key:string; aim:number}|null}
  strong:Record<Element,readonly Element[]>
  heroCards(id:number,p:Book):readonly Move[]
  deckCards(deck:string,p:Book):readonly Move[]
  energy:{unlock:number; effect(element:Element,reduced:boolean):Effect}
}

// Only a negative proof, never an assurance of success. A played card cannot
// be drawn again. Count even the cards we may never see, allow every chain,
// every full-strength boost and whichever duet branch would help the most.
export function markWarning(C:Rules,p:Book,stage:Stage):string {
  if(!C?.marks || !p || p.battle || !stage || stage.master || stage.tier || stage.light ||
      !Number.isInteger(p.cleared) || stage.id>p.cleared+1 || p.seals?.includes(stage.id) ||
      stage.cards?.length!==14 || p.team?.length!==2 || !p.deck) return ''
  const g=C.marks.goal(stage.id)
  if(!g)return ''
  const {key,aim}=g
  const deck=p.team.flatMap(id=>C.heroCards(id,p)).concat(C.deckCards(p.deck,p))
  if(deck.length!==14 || ![...deck,...stage.cards].every(c=>c&&Object.hasOwn(C.strong,c.element)))return ''
  const tones=deck.map(c=>c.element)
  const distinct=new Set(tones)
  if(key==='colors'||key==='spectrum')
    return distinct.size<aim?'当前牌组只有 '+distinct.size+' 种元素，换搭档或战术凑够 '+aim+' 种。':''
  if(key==='links'){
    // Every different-color transition uses at least one card outside the
    // largest color group. Each such card touches at most two transitions.
    const peak=Math.max(...Array.from(distinct,x=>tones.filter(y=>x===y).length))
    const cap=2*(deck.length-peak)
    return cap<aim?(cap?'这副牌最多连携 '+cap+' 次':'这副牌无法连携')+'，试试增加其他元素。':''
  }
  if(['counter','combo','finish','loaded','suppress'].includes(key)){
    const foe=new Set(stage.cards.map(c=>c.element))
    const cap=tones.filter(x=>C.strong[x].some(y=>foe.has(y))).length
    return cap<aim?(cap?'这副牌最多克制敌牌 '+cap+' 次':'这副牌无法克制敌牌')+'，试试换搭档或战术。':''
  }
  if(!['heal','pierce','charge','charged','prepared','blocked'].includes(key))return ''
  const colors=Object.keys(C.strong) as Element[]
  const stars=stage.id>=C.energy.unlock
  // Level bonus is at most two shields for each of the three rounds.
  let cap=key==='blocked'?3*2:0
  for(const c of deck){
    const pair=c.pair
    const branches=pair?colors.map(x=>duetEffect(pair,x)):[]
    const boost=stars?C.energy.effect(c.element,false):{}
    if(key==='pierce'){
      if(c.pierce||c.element==='月'||boost.pierce||branches.some(b=>b?.pierce))cap++
    }else if(key==='heal'||key==='blocked'){
      // Count even unused healing as potential shield, covering the ticket's
      // overheal and water boosts without having to identify specific relics.
      cap+=c.heal+(c.element==='水'?3:0)+(boost.heal||0)+Math.max(0,...branches.map(b=>b?.heal||0))
      if(key==='blocked')cap+=c.shield+(c.element==='光'?3:0)+(boost.shield||0)+Math.max(0,...branches.map(b=>b?.shield||0))
    }else{
      const sum=(c.charge||0)+(c.element==='风'?1:0)+(boost.charge||0)+Math.max(0,...branches.map(b=>b?.charge||0))
      cap+=key==='charge'?sum:Number(sum>0)
    }
  }
  if(!(cap<aim))return ''
  if(key==='heal')return (cap?'全套最多回复 '+cap+' 点生命':'这副牌无法回复生命')+'，试试带上璃歌。'
  if(key==='blocked')return '全场最多格挡 '+cap+' 点，试试加入光牌或厚盾牌。'
  if(key==='pierce')return (cap?'全套最多穿盾 '+cap+' 次':'这副牌无法穿盾')+'，试试加入月牌或穿盾技。'
  return (cap?'这副牌最多蓄势 '+cap+(key==='charge'?' 点':' 次'):'这副牌无法蓄势')+'，试试加入蓄势牌或风牌。'
}
// Only suggest a deck when its actual visible fourteen cards contain enough
// different elements. Team, skill variants and fourth-slot equipment stay put.
// Opening a suggestion is a preview, never an equip action.
export function colorOptions(C:Rules&{decks:readonly {id:string;name:string;unlock:number}[]},p:Book,stage:Stage) {
  const goal=C.marks.goal(stage.id)
  if(!goal || !['colors','spectrum'].includes(goal.key) || !markWarning(C,p,stage)) return []
  const heroes=p.team.flatMap(id=>C.heroCards(id,p))
  const colors=(deck:string)=>new Set(heroes.concat(C.deckCards(deck,p)).map(c=>c.element))
  const current=colors(p.deck)
  return C.decks.filter(d=>d.unlock<=p.cleared && d.id!==p.deck).map(d=>{
    const tones=colors(d.id)
    return {id:d.id,name:d.name,count:tones.size,added:[...tones].filter(c=>!current.has(c))}
  }).filter(d=>d.count>=goal.aim).sort((a,b)=>b.count-a.count || a.added.length-b.added.length).slice(0,2)
}
