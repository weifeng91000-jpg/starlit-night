import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
globalThis.window={}
await import('./campaign.js')
const C=window.Campaign
delete globalThis.window
for(const id of [-1,0,31,1.2,'1',Infinity,NaN,null])assert.equal(C.sparring(id),null)
const expected=['听潮','听风引弦','启明星','热风','珍珠水幕','迎风架枪','听风引弦','听风引弦','潮墙','落樱刺',
'火羽','珍珠水幕','迎风架枪','光矢','光矢','折羽','镜阵','听风引弦','迎风架枪','折羽','壁垒','千樱吹雪',
'听潮','白浪','听潮','星轨','壁垒','落樱刺','千樱吹雪','星轨']
const before=JSON.stringify([C.stages,C.heroes,C.decks]), seen=new Set()
for(const s of C.stages){
 const l=C.sparring(s.id)
 assert.ok(l&&l.stage.id===s.id)
 assert.ok(!seen.has(l.topic))
 seen.add(l.topic)
 assert.equal(l.routes.filter(r=>r.win).length,1)
 const best=l.routes.find(r=>r.win)
 assert.equal(best.beats[0].move.name,expected[s.id-1])
 for(const c of l.hand){
   assert.ok(c.hero?c.hero<=3&&(s.id>=4||c.hero<=2):C.decks.some(d=>d.unlock<s.id&&d.cards.includes(c)))
   const file=c.hero?'sigil-':'spell-'
   assert.equal(readFileSync('assets/'+file+c.id+'.webp').toString('ascii',8,12),'WEBP')
 }
 const pool=[...s.cards]
 for(const f of l.foes){
   assert.notEqual(pool.indexOf(f),-1)
   pool.splice(pool.indexOf(f),1)
 }
 for(const [j,r] of l.routes.entries()){
   assert.equal(r.win,r.p>r.e)
   const clone=structuredClone(C.start({...C.initial(),cleared:s.id-1},s.id,[1,2],'dawn',[1,2],1))
   const observer=(life)=>({hp:life,maxHp:26,last:'',charge:0,shield:0,...(s.id>=4?{energy:0}:{})})
   clone.player=observer(l.hp)
   clone.enemy=observer(l.enemyHP)
   for(const [i,row] of r.beats.entries()){
     assert.equal(row.move,l.hand[i===0?j:1-j])
     clone.player.hand=[row.move.id]
     clone.turn=i+3
     clone.intent=l.foes[i].id
     const res=C.preview(clone,0)
     assert.deepEqual(res.player,row.player)
     assert.deepEqual(res.enemy,row.enemy)
     assert.equal(res.winner,i===0?null:r.win?'player':'enemy')
     for(const side of ['player','enemy']){
       const {hp,shield,energy,charge}=res[side]
       Object.assign(clone[side],{hp,shield,energy,charge,last:side==='player'?row.move.element:row.intent.element})
     }
   }
 }
}
assert.equal(seen.size,30)
assert.equal(JSON.stringify([C.stages,C.heroes,C.decks]),before)
console.log('两拍拆招 30 关。60 种顺序、120 次实战预览，逐拍血盾、克制、首领机制与胜负均一致。')

