/** Settlement is synchronous. A screen can render the same receipt repeatedly
 * without touching the save, playing a reward animation or granting it twice.
 * Campaign.finish consumes the fight before this single write. */
interface Numbers { [key:number]:number|undefined }
interface Progress {
  pool: { tickets:number; owned:number[]; copies:Numbers }
  xp:Numbers
  bonds:Numbers
}
interface Clear {
  stageId:number
  win:boolean
  tickets:number
  first:boolean
  newTactics?:readonly { hero:number; name:string }[]
}
interface Promotion {
  id:number
  from:number
  to:number
  bond:number
  bonus:number
  learned:string
}

function xp(st:Progress,id:number):number {
  return (st.xp[id] || 0) + 30 * (st.pool.copies[id] || 0)
}
function rank(experience:number) { return 1 + Math.floor(experience / 100) }
function expedition(st:Progress, team:readonly number[], result:Clear, boss:boolean) {
  if (!result.win || team.length !== 2 || team[0] === team[1] ||
      !team.every(id => st.pool.owned.includes(id))) throw new Error('远征结算缺少有效的获胜队伍')
  const { stageId, first, newTactics=[] } = result
  const grant = globalThis.StarportRules?.('journey.promote',{
    stage:stageId,first,boss,tickets:result.tickets,owned:st.pool.owned.includes(3),
    team:team.map(id=>({id,xp:st.xp[id]||0,copies:st.pool.copies[id]||0,bond:st.bonds[id]||0,
      learned:newTactics.find(card=>card.hero===id)?.name||''})),
  }) as {join:boolean;tickets:number;growth:Promotion[];bonus:string[];xp:number;bond:number;dispatch:boolean}|undefined
  const {join,tickets,...receipt}=grant??legacyGrant(st,team,result,boss)
  if(join)st.pool.owned.push(3)
  st.pool.tickets += tickets
  for(const g of receipt.growth) {
    st.xp[g.id] = (st.xp[g.id]||0)+receipt.xp
    st.bonds[g.id] = g.bond
  }
  return receipt
}
function legacyGrant(st:Progress, team:readonly number[], result:Clear, boss:boolean) {
  const { stageId, first, newTactics=[] } = result
  const amount = first ? (boss ? 70 : 45) : (boss ? 20 : 12)
  const friendship = first ? 2 : 1
  const recruit = first && stageId === 3
  const duplicate = recruit && st.pool.owned.includes(3)
  const messages:string[]=[]
  if (recruit) messages.push(duplicate ? '绯雪已结契 · 另赠契约信 × 1' : '结契 SSR · 绯雪')
  if (first && stageId === 5) messages.push('解锁伙伴援护')
  const growth:Promotion[] = team.map(id=>{
    const skill = newTactics.find(card => card.hero === id)
    const from=xp(st,id)
    const bonus=skill?2:0
    return {
      id,from,to:from+amount,bonus,learned:skill?.name||'',
      bond:(st.bonds[id]||0)+friendship+bonus,
    }
  })
  return {join:recruit&&!duplicate,tickets:result.tickets+Number(duplicate),
    xp:amount,bond:friendship,bonus:messages,growth,dispatch:first&&boss}
}
export const progression = Object.freeze({xp, rank, expedition})
