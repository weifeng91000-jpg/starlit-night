/**
 * A duet replaces the fourth tactic only. Its two effects inspect the publicly
 * visible prior element, not the order of the partners or the next draw.
 */
import type {Element} from './contracts'
type Bonus={attack?:number;shield?:number;heal?:number;pierce?:true;charge?:number;reflect?:number}
type Pattern={id:number; name:string; element:Element; attack:number; shield:number; branches:Partial<Record<Element,Bonus>>}
export const patterns:Pattern[]=[
  {id:12,name:'潮汐弦音',element:'水',attack:6,shield:2,
    branches:{月:{attack:5,pierce:true},水:{shield:5,reflect:5}}},
  {id:13,name:'飞花逐月',element:'月',attack:7,shield:1,
    branches:{风:{attack:5},月:{shield:5,charge:5}}},
  {id:23,name:'回雪涌泉',element:'风',attack:6,shield:2,
    branches:{风:{attack:5,charge:3},水:{heal:5}}},
]
export const duetIds=patterns.map(o=>o.id)
export function duetCrew(id:number) {
  return duetIds.includes(id) ? [Math.floor(id/10),id%10] : []
}
export function teamDuet(team:number[]|undefined){
  if(!team||team.length!==2)return 0
  const [first,second]=team
  if(!Number.isInteger(first)||!Number.isInteger(second)||!first||!second||first>3||second>3||first<1||second<1)return 0
  const id=10*Math.min(first,second)+Math.max(first,second)
  return duetIds.includes(id)?id:0
}
export function bonusName(b:Bonus) {
  return [b.attack&&'攻+'+b.attack,b.shield&&'盾+'+b.shield,b.heal&&'治疗'+b.heal,b.pierce&&'穿盾',
    b.charge&&'蓄势+'+b.charge,b.reflect&&'反伤上限'+b.reflect].filter(Boolean).join(' ')
}
const available=new Map(patterns.map(o=>[o.id,o]))
export function duetEffect(id:number,prev:Element|'') {
  return prev?available.get(id)?.branches[prev]:undefined
}
type Profile={
  campaign?:{cleared:number;team:number[];duet?:number;reserve?:number;relic?:number;battle?:unknown}
  pool?:{owned?:number[]}
  letters?:Record<string,boolean>
  dawns?:Record<number,boolean>
  endings?:Record<string,{id?:number}>
  afterhours?:Record<number,{album?:Record<number,unknown>}>
  chords?:number[]
  bonds?:Record<number,number>
}
export function echoOpen(st:Profile,id:number) {
  const looks = id===1?['field','night','gala']:['field','night']
  const cleared=st.campaign?.cleared??0, dawn=!!st.dawns?.[id]
  const ending=Object.values(st.endings||{}).some(entry=>entry?.id===id)
  const album=[0,1,2].some(k=>st.afterhours?.[id]?.album?.[k])
  const letter=looks.some(look=>[0,1].some(k=>st.letters?.[id+'-'+look+'-'+k]===true))
  const open=globalThis.StarportRules?.('story.echo',{cleared,dawn,ending,album,letter})
  return typeof open==='boolean'?open:cleared>=5||dawn||ending||album||letter
}
export function duetOpen(st:Profile,id:number) {
  return duetIds.includes(id) && duetCrew(id).every(n=>st.pool?.owned?.includes(n)&&echoOpen(st,n))
}
export function heard(st:Profile,id:number) {
  return duetCrew(id).filter(n=>st.chords?.includes(id*10+n))
}
export function validSongs(st:Profile) {
  const log=st.chords
  return Array.isArray(log)&&log.length<=6&&new Set(log).size===log.length&&
    Array.from(log).every(v=>{
      const id=Math.floor(v/10)
      return Number.isInteger(v)&&duetCrew(id).includes(v%10)&&duetOpen(st,id)
    })
}
export function validDuet(st:Profile|undefined,id:number,team:number[]){
  return !!id && teamDuet(team)===id && (!st || (duetOpen(st,id)&&heard(st,id).length>0))
}
export function equipDuet(st:Profile,id:number) {
  const p=st?.campaign
  if(!p||p.battle)return false
  if(id===0){delete p.duet;return true}
  if(!validDuet(st,id,p.team))return false
  p.duet=id
  delete p.reserve
  delete p.relic
  return true
}
// Only called after the player has seen and accepted both changes. Preserve
// the order of the existing party if it already matches the performers.
export function arrangeDuet(st:Profile,id:number) {
  const p=st?.campaign
  if(!p||p.battle||!duetOpen(st,id)||!heard(st,id).length)return false
  if(teamDuet(p.team)!==id)p.team=duetCrew(id)
  return equipDuet(st,id)
}
// At most one award per pair. Rehearsing the other route adds its unique
// ending to the collection, never an extra boost or a change of active crew.
export function rememberDuet(st:Profile,id:number,lead:number) {
  if(!duetOpen(st,id)||!duetCrew(id).includes(lead))return null
  const prior=heard(st,id)
  const result=globalThis.StarportRules?.('story.duet',{lead,heard:prior}) as {fresh:boolean,bond:number}|undefined
  if(result ? !result.fresh : prior.includes(lead))return {first:false,fresh:false}
  const gain=result?.bond??(prior.length?0:3)
  ;(st.chords??=[]).push(id*10+lead)
  if(gain){
    const bonds=st.bonds??={}
    for(const n of duetCrew(id))bonds[n]=(bonds[n]||0)+gain
  }
  return {first:gain>0,fresh:true}
}

