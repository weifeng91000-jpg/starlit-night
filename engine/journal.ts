type Role = 1 | 2 | 3
type StageBook = {
  logbook?: number[]
  pool: { owned: number[]; tickets: number; draws: number }
  campaign?: { cleared?: number }
  letters?: Record<string, boolean>
  afterhours?: Record<number, { album?: Record<number, unknown> }>
  endings?: Record<number, { id?: number }>
  trained?: Record<number, number | boolean>
  battles?: Record<number, boolean>
  puzzles?: number[]
}
const roles = [1, 2, 3] as const
const titles = ['弦月摘星', '潮音抱珠', '花祭狐铃']
const main = { 1: [11,12,16,17,21,22], 2: [33,34], 3: [39,40] }
const chapters = [5, 10, 15, 20, 25, 30] as const
const isRole = (v: number): v is Role => roles.some(id => id === v)
function keepsakes(st: StageBook, id: Role) {
  const invitations = main[id].filter(page => st.endings?.[page]?.id === id).length
  const nights = [0,1,2].filter(k => !!st.afterhours?.[id]?.album?.[k]).length
  const outfits = id === 1 ? ['field', 'night', 'gala'] : ['field', 'night']
  let privateNotes = 0
  for (const look of outfits) for (let i = 0; i < 2; i++)
    if (st.letters?.[id + '-' + look + '-' + i] === true) privateNotes++
  const stamps = +!!invitations + +!!nights + +!!privateNotes
  return {
    id, invitations, total: main[id].length, nights, privateNotes, notes: outfits.length * 2,
    earned: stamps === 3, stamps, title: titles[id - 1]!,
  }
}
// Completion is derived from the actual collections. The save only carries permanent
// receipts (1–15), a single selected brooch (31–33), and replies in postmark order (41–52).
function worn(st: StageBook) {
  const id = (st.logbook?.find(n => n >= 31 && n <= 33) || 30) - 30
  return isRole(id) && keepsakes(st, id).earned ? id : 0
}
function wear(st: StageBook, id: number) {
  if (id !== 0 && !(isRole(id) && keepsakes(st, id).earned)) return false
  if (worn(st) === id) return false
  const receipts = (st.logbook || []).filter(n => n < 31 || n > 33)
  if (id) receipts.push(30 + id)
  st.logbook = receipts
  return true
}
function mail(st: StageBook) {
  return chapters.map((stage, index) => {
    const receipt = 41 + 2 * index
    const delivered = (st.campaign?.cleared || 0) >= stage
    const answer = !delivered ? -1 : st.logbook?.includes(receipt) ? 0 : st.logbook?.includes(receipt + 1) ? 1 : -1
    return { stage, delivered, answer, receipt }
  })
}
function reply(st: StageBook, stage: number, choice: number) {
  const post = mail(st).find(row => row.stage === stage)
  if (!post?.delivered || post.answer !== -1 || (choice !== 0 && choice !== 1)) return false
  ;(st.logbook ??= []).push(post.receipt + choice)
  return true
}
function overview(st: StageBook) {
  const girls = roles.map(id => keepsakes(st, id))
  const count = (key: 'invitations' | 'nights' | 'privateNotes') => girls.filter(g => g[key] > 0).length
  const cleared = st.campaign?.cleared || 0
  const posts = mail(st)
  const solved = new Set(st.puzzles).size
  const all = [
    ['初试锋芒', '赢得任意一场武器试炼', 'practice', Object.values(st.trained || {}).filter(Boolean).length, 1],
    ['纸上的约定', '在任意装扮下赴约，收录一封私笺', 'date', count('privateNotes'), 1],
    ['并肩入夜', '赢得一场主线邀约战斗', 'start', roles.filter(id => st.battles?.[id]).length, 1],
    ['天亮以前', '与任意一人达成主线结局', 'start', count('invitations'), 1],
    ['星海有回声', '累计完成十次正式召唤', 'summon', st.pool.draws, 10],
    ['初航', '赢下远征第一关', 'frontier', cleared, 1],
    ['灯下的残局', '解开一道星盘残局', 'atlas', solved, 1],
    ['散场后再见', '收录任意一个夜游结局', 'night', count('nights'), 1],
    ['三人来信', '各收录一封紫弦、璃歌、绯雪的私笺', 'date', count('privateNotes'), 3],
    ['蝴蝶扣', '集齐任意一枚纪念胸针的三种印记', 'pin', girls.filter(g => g.earned).length, 1],
    ['并肩走到天明', '与三人分别达成主线结局', 'start', count('invitations'), 3],
    ['不期而遇', '与八位伙伴全部结契', 'summon', st.pool.owned.length, 8],
    ['六封回音', '回复六章的全部战地来信', 'mail', posts.filter(p => p.answer !== -1).length, 6],
    ['星盘铭刻', '解开全部十八道残局', 'atlas', solved, 18],
    ['从长夜归港', '通关第六章，完成三十关远征', 'frontier', cleared, 30],
  ] as const
  const facts = all.map(([, , ,value,target],i)=>({value,target,claimed:!!st.logbook?.includes(i+1)}))
  const progress = globalThis.StarportRules?.('journey.journal',{goals:facts}) as
    {goals:{complete:boolean,value:number,claimed:boolean}[],ready:number}|undefined
  const goals = all.map(([title, text, route, value, target], i) => ({
    id: i + 1, title, text, route, target,
    ...(progress?.goals[i]??{value: Math.min(value, target), complete: value >= target, claimed: facts[i]!.claimed}),
  }))
  const ready = progress?.ready ?? goals.filter(g => g.complete && !g.claimed).length
  const pending = posts.filter(post => post.delivered && post.answer < 0).length
  return { girls, posts, goals, ready, pending, pin: worn(st) }
}
function claim(st: StageBook, goal: number) {
  const item = overview(st).goals.find(g => g.id === goal)
  if (!item?.complete || item.claimed || !Number.isSafeInteger(st.pool.tickets + 1)) return false
  const grant = globalThis.StarportRules?.('journey.award',{kind:'journal',complete:item.complete,claimed:item.claimed}) as {tickets:number}|undefined
  ;(st.logbook ??= []).push(goal)
  st.pool.tickets+=grant?.tickets??1
  return true
}
export const journal = Object.freeze({ overview, claim, reply, wear })

