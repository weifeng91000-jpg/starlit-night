// 放在 campaign.js 旁执行。首领会留意不花星能的反打，普通敌人保持旧判断。
import assert from 'node:assert/strict'
globalThis.window={}
await import('./campaign.js')
const C=window.Campaign
delete globalThis.window
function reach(id,seed,team,deck,commands){
 const campaign={...C.initial(),team,deck,cleared:30}
 const st={campaign,pool:{owned:[1,2,3,4,5,6,7,8]}}
 const b=C.challenge(st,id,()=>3,seed)
 for(const c of commands){
   const a=c==='+'?{type:'next'}:'abcdef'.includes(c)?{type:'swap',index:'abcdef'.indexOf(c)}:{type:'play',index:Number(c)-1}
   assert.ok(C.act(b,a).length)
 }
 assert.equal(b.player.energy,3)
 assert.equal(b.turn,3)
 return b
}
const queen=reach(5,22,[1,4],'cinder','5b5')
assert.equal(queen.intent,'moth3')
assert.equal(C.view(queen).canSwap,false)
const wins=[]
for(const [index,id] of queen.player.hand.entries())for(const boost of [false,true]){
 if(C.preview(queen,index,boost).winner==='player')wins.push([id,boost])
}
assert.deepEqual(wins,[['cinder1',true]])

// 古龙可亮葬星挡住全部 9 张公开未出牌的 18 种回应。
const dragon=reach(30,16,[1,6],'tide','3d32+1c2')
assert.equal(dragon.intent,'dragon5')
const crew=dragon.team.flatMap(id=>C.heroCards(id,dragon)).concat(C.deckCards(dragon.deck,dragon))
const unseen=crew.filter(c=>!dragon.player.used.includes(c.id))
assert.equal(unseen.length,9)
for(const {id} of unseen){
 // 意图已锁定。逐张替换反事实手牌，不让对手重算。
 const b=structuredClone(dragon),s=b.player
 if(!s.hand.includes(id)){
   const i=s.pile.indexOf(id)
   assert.ok(i>=0)
   ;[s.hand[0],s.pile[i]]=[s.pile[i],s.hand[0]]
 }
 for(const boost of [false,true])assert.equal(C.preview(b,s.hand.indexOf(id),boost).winner,'enemy',id)
}
// 非首领若也启用复核，此处将误改为裂羽。
assert.equal(reach(12,2,[1,2],'nova','4b52+3b1').intent,'kite3')
console.log('普通首领通过 · 磷粉与火羽、古龙 18 种公开回应、斑羽猎手不变')
