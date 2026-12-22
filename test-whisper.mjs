import assert from 'node:assert/strict'
globalThis.window={}
await import('./campaign.js')
await import('./runtime.js')
const {Campaign:C,StarRuntime:{whisper}}=window
delete globalThis.window
let turns=0, questions=0, missed=0
const topics=new Set(), speakers=new Set()
const art={button:(key,t)=>'<button data-ft="'+key+'">'+t+'</button>',img:n=>'asset'+n,
  colors:Object.fromEntries(Object.keys(C.strong).map(k=>[k,'#fff'])),
  name:id=>C.heroes[id].name,icon:()=>'',art:()=>''}
function check(b){
  const v=C.view(b),origin=JSON.stringify(b)
  if(v.phase!=='play'||v.hand.length<2||v.master||v.stage.tier||v.light){
    assert.deepEqual(whisper.lessons(v,C,false),[])
    return
  }
  const table=new Proxy(v,{get(a,k){assert(!['seed','log','trace','pile','used'].includes(k));return a[k]}})
  turns++
  for(const spend of v.player.energy===3?[true,false]:[false]){
    const items=whisper.lessons(table,C,spend)
    const canHold=v.hand.some((_,index)=>C.preview(b,index,spend).winner!=='enemy')
    if(!items.length){missed++;continue}
    assert(items.length<=3)
    for(const [i,item]of items.entries()){
      const {correct,pair,hero,metric,title}=item
      questions++
      speakers.add(hero)
      topics.add(title)
      assert(v.team.includes(hero))
      assert.notEqual(pair[0].index,pair[1].index)
      assert(metric(pair[correct])>metric(pair[1-correct]))
      if(canHold)assert.notEqual(pair[correct].out.winner,'enemy')
      for(const option of pair){
        assert.equal(option.card.id,v.hand[option.index].id)
        assert.equal(option.use,spend)
        assert.deepEqual(option.out,C.preview(b,option.index,option.use))
      }
      if(questions<45||i===0&&v.turn===3){
        for(const answer of [undefined,0,1]){
          const html=whisper.render(table,items,i,answer,art)
          assert(!/NaN|undefined|>null</.test(html))
          assert.equal(html.includes('预选这张'),answer!==undefined)
          assert.equal(html.includes('答对了'),answer===correct)
          if(answer!==undefined&&pair.some(t=>t.out.winner==='enemy'))assert(html.includes('本局负'))
          assert(!html.includes('data-ft="play"'))
        }
      }
    }
  }
  assert.equal(JSON.stringify(b),origin)
}
const owned=[1,2,3,4,5,6,7,8]
// 穿盾不耗敌方余盾。两边归零时，概念题答对也可能输掉整场。
{
  const b=C.challenge({campaign:{...C.initial(),cleared:1},pool:{owned:[1,2]}},2,()=>1,1519713872)
  for(const i of [3,0,2,0,-1,4,1])assert(C.act(b,i<0?{type:'next'}:{type:'play',index:i}).length)
  assert.equal(C.preview(b,1).winner,'enemy')
  assert.equal(C.preview(b,0).winner,null)
  assert.ok(whisper.lessons(C.view(b),C,false).length)
  check(b)
}
for(let i=1;i<=90;i++){
  const id=i%30+1, team=[i%8+1,(i+3)%8+1]
  const s={campaign:{...C.initial(),cleared:30,team,deck:C.decks[i%7].id},pool:{owned}}
  const b=C.challenge(s,id,()=>2,9001*i,false)
  while(b.phase!=='done'){
    check(b)
    const a=b.phase==='play'?C.hint(b):{type:'next'}
    assert(C.act(b,a).length)
  }
  check(b)
  if(i<=8)check(C.rival.open(s,i,'crown',i).battle)
}
assert.equal(topics.size,12)
assert.equal(speakers.size,8)
assert(missed<=turns*.04)
console.log('牌桌耳语通过。覆盖 '+speakers.size+' 位搭档、'+turns+' 个牌面和 '+questions+' 道题。'+missed+' 个同效牌面退回对照。')

