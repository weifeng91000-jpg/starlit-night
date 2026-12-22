// The only durable data here are conquered stage numbers and which postcard
// replies were actually chosen. A photo location itself is computed on demand.
type RecordBook={
  cleared:number
  seals?:number[]
  notes?:number[]
}
const sites=[
  {title:'七灯夜渡',hero:1},
  {title:'珠泉月汐',hero:2},
  {title:'飞铃云渡',hero:3},
  {title:'停摆镜厅',hero:1},
  {title:'执旗晴庭',hero:3},
  {title:'归信星河',hero:2},
] as const
export type ChapterSite=(typeof sites)[number]
const minimum=3
const range=(n:number,max:number)=>Number.isInteger(n)&&n>0&&n<=max
const belongs=(c:number,n:number)=>Math.ceil(n/5)===c
function unlock(book:RecordBook,c:number){
  return range(c,6)&&book.cleared>=c*5&&(book.seals||[]).filter(n=>belongs(c,n)).length>=minimum
}
function describe(book:RecordBook,c:number){
  if(!range(c,sites.length))return null
  const site=sites[c-1]!
  const ids=Array.from({length:5},(_,i)=>5*c-4+i)
  const seals=ids.filter(n=>book.seals?.includes(n))
  const count=seals.length
  const open=unlock(book,c)
  const boss=book.cleared>=c*5
  const replies=open?(book.notes||[]).filter(n=>Math.floor(n/10)===c).map(n=>n%10):[]
  const todo=[!boss?'通关 '+c+'-5':'',count<minimum?'再获 '+(minimum-count)+' 枚本章星印':''].filter(Boolean)
  return {...site,chapter:c,garden:c+3,ids,seals,count,boss,open,replies,last:replies.at(-1)||0,
    complete:count===5,reason:todo.join('，')}
}
function all(book:RecordBook){
  return sites.map((_,i)=>describe(book,i+1)!)
}
function validSeals(book:RecordBook){
  return book.seals===undefined||(Array.isArray(book.seals)&&book.seals.length<=30&&
    new Set(book.seals).size===book.seals.length&&book.seals.every(n=>range(n,Math.min(30,book.cleared))))
}
function validNote(book:RecordBook,id:number){
  return Number.isSafeInteger(id)&&range(id%10,2)&&unlock(book,Math.floor(id/10))
}
function validNotes(book:RecordBook){
  return validSeals(book)&&(book.notes===undefined||(Array.isArray(book.notes)&&book.notes.length<=12&&
    new Set(book.notes).size===book.notes.length&&book.notes.every(n=>validNote(book,n))))
}
function absorb(book:RecordBook,save:RecordBook){
  if(Array.isArray(save.seals)){
    const seals=[...new Set(save.seals.filter(n=>range(n,Math.min(30,book.cleared))))]
    if(seals.length)book.seals=seals
  }
  if(Array.isArray(save.notes)){
    const notes=[...new Set(save.notes.filter(id=>validNote(book,id)))]
    if(notes.length)book.notes=notes
  }
}
function respond(book:RecordBook,c:number,reply:number){
  if(!range(reply,2)||!unlock(book,c))return false
  const n=c*10+reply
  if(book.notes?.includes(n))return false
  ;(book.notes??=[]).push(n)
  return true
}
export type ChapterCard=NonNullable<ReturnType<typeof describe>>
export const keepsake=Object.freeze({describe,all,minimum,respond,absorb,valid:validNotes})
