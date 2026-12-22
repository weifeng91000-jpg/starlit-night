// Compare all options on a public frame against the live resolver. No copy of
// the RNG or private hand enters the comparison and neither selection nor pinning plays.
import assert from 'node:assert/strict'
globalThis.window={}
await import('./campaign.js')
await import('./runtime.js')
const {Campaign:C,StarRuntime:{compare:T}}=window
delete globalThis.window
const level=()=>3
const covered=new Set()
let options=0,turns=0,preserved=0,swings=0
let whatIf=0,swapped=0,extra=0
function check(b) {
  const v=C.view(b)
  if(b.phase!=='play'){
    assert.equal(T.begin(v,0,false,C.rehearse),null)
    return
  }
  const snapshot=structuredClone(b)
  const old=structuredClone(v)
  const blocked=new Set(['seed','pile','moves','used','trace','log'])
  const guard=target=>new Proxy(target,{get(a,k){
    assert(!blocked.has(k),'accessed '+k)
    return a[k]
  }})
  const board=guard({...v,player:guard(v.player),enemy:guard(v.enemy)})
  const rows=T.options(board,C.rehearse)
  const recipe={...v,tactics:b.tactics}
  const roster=recipe.team.flatMap(id=>C.heroCards(id,recipe)).concat(C.deckCards(recipe.deck,recipe))
  const stock=T.stock(board,roster,b.player.used,C.strong,C.rehearse)
  if(v.canSwap){
    assert(stock)
    const ids=stock.moves.map(x=>x.a.card.id)
    assert.deepEqual([...ids].sort(),[...b.player.pile].sort())
    assert.equal(stock.wins,stock.moves.filter(x=>x.a.out.winner==='player'||x.b?.out.winner==='player').length)
    assert.equal(stock.counters,stock.moves.filter(x=>C.strong[x.a.card.element].includes(v.intent.element)).length)
    if(!stock.heldWins&&stock.wins)extra++
    const other=structuredClone(b)
    other.player.pile.reverse()
    other.enemy.pile.reverse()
    other.enemy.hand.reverse()
    assert.deepEqual(T.stock(C.view(other),roster,b.player.used,C.strong,C.rehearse),stock)
    for(const choice of stock.moves){
      const copy=structuredClone(b)
      const i=copy.player.pile.indexOf(choice.a.card.id)
      ;[copy.player.pile[0],copy.player.pile[i]]=[copy.player.pile[i],copy.player.pile[0]]
      assert(C.act(copy,{type:'swap',index:0}).length)
      assert.equal(copy.player.hand[0],choice.a.card.id)
      assert.equal(copy.intent,b.intent)
      assert.deepEqual(C.preview(copy,0,false),choice.a.out)
      if(choice.b)assert.deepEqual(C.preview(copy,0,true),choice.b.out)
      assert.equal(T.stock(C.view(copy),roster,copy.player.used,C.strong,C.rehearse),null)
      whatIf+=choice.b?2:1
    }
    swapped++
  }else assert.equal(stock,null)
  const modal=T.begin(board,-1,true,C.rehearse)
  assert(modal.isCurrent(board))
  assert(!modal.isCurrent(old))
  assert.equal(rows.length,v.player.energy===3?2:1)
  assert.equal(modal.pick().boost,rows.length===2)
  modal.actions.pick(NaN)
  modal.actions.pick(-1)
  modal.actions.strength(34)
  assert.equal(modal.pick().index,0)
  const decisions=new Set()
  for(const [i,list] of rows.entries()){
    assert.equal(list.length,v.hand.length)
    modal.actions.strength(i)
    for(const [j,row] of list.entries()){
      const actual=C.preview(b,j,!!i)
      assert.deepEqual(row.out,actual)
      assert.equal(row.bank,!!(rows[1]&&!v.light&&!v.player.wins&&C.preview(b,j,false).winner==='player'))
      if(row.bank)preserved++
      decisions.add(actual.winner)
      assert.equal(row.mood,actual.winner==='player'?'won':actual.winner==='enemy'?'lost':'open')
      modal.actions.pick(j)
      assert.deepEqual(modal.pick(),{index:j,id:v.hand[j].id,boost:!!i})
      if(!j)modal.actions.pin()
      const delta=T.difference(rows[0][0],row)
      assert.doesNotMatch(delta,/NaN|undefined|null|Infinity/)
      ++options
    }
    const colors=Object.fromEntries([...v.hand,v.intent].map(c=>[c.element,'gold']))
    const html=modal.render({button:(cmd,l,c,attrs='')=>'<button '+attrs+'>'+l+'</button>',art:()=>'',colors,icon:()=>''})
    assert.doesNotMatch(html,/NaN|undefined|null|Infinity/)
    assert.equal((html.match(/aria-label="对照第/g)||[]).length,v.hand.length)
  }
  if(decisions.has('player')&&decisions.has('enemy'))swings++
  assert.deepEqual(v,old)
  assert.deepEqual(b,snapshot)
  covered.add(b.version)
  ++turns
}
function run(b,move){
  while(b.phase!=='done'){
    check(b)
    const a=b.phase==='play'?C.hint(b):{type:'next'}
    assert(move(a).length)
  }
  check(b)
}
for(let n=1;n<=30;n++){
  for(const master of n%5===0?[false,true]:[false]){
    const st={campaign:{...C.initial(),cleared:30,team:n%2?[1,2]:[3,5],deck:n%3?'wing':'dawn'},pool:{owned:[1,2,3,4,5,6,7,8]}}
    const b=C.challenge(st,n,level,1991*n,master)
    run(b,a=>C.act(b,a))
  }
}
for(let n=1;n<=8;n++){
  const s={campaign:{...C.initial(),cleared:30,deck:'glass'},pool:{owned:[1,2,3,4,5,6,7,8]}}
  const duel=C.rival.open(s,n,n%2?'crown':'spar',n*197)
  run(duel.battle,a=>C.rival.act(duel,a))
  const runlight=C.relay.open(s,level,n*123)
  while(runlight.phase==='route'){
    const b=C.relay.pick(runlight,runlight.watch%2)
    run(b,a=>C.relay.act(runlight,a))
    if(runlight.phase==='result')C.relay.next(runlight)
  }
}
assert.deepEqual([...covered].sort(),[1,2,3,4,5])
assert(preserved>0&&swings>0&&turns>300)
assert(swapped>100&&extra>0)
console.log('余牌试算通过',swapped,'拍',whatIf,'个换入预演，其中',extra,'拍手中无胜牌但余牌可胜。')
console.log('手牌对照通过',turns,'拍',options,'个选项，其中',swings,'拍可直接逆转，',preserved,'个选项可留能。')
