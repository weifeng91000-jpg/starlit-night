// Export only reachable public hands for two editor practice scenes.
// The native player computes scores in turns.gd. No JS runtime is needed in Godot.
import {writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
globalThis.window={}
await import('./campaign.js')
const C=window.Campaign, cases=[]
const card=c=>({hero:c.hero,element:c.element,name:c.name,kind:c.kind,desc:c.desc,
  attack:c.attack,shield:c.shield,heal:c.heal,symbol:(c.hero?'sigil-':'spell-')+c.id})
let request
window.StarBattle={settle(f){request=structuredClone(f)}}
function build(name,stage,deck,team,seed,line,canSwap){
 const p={pool:{owned:[1,2,3]},campaign:{...C.initial(),cleared:stage-1,team,deck}}
 const b=C.challenge(p,stage,()=>3,seed)
 for(const x of line){
  const i='123456ABCDEF'.indexOf(x)
  const act=x==='+'?{type:'next'}:x==='-'?{type:'pass'}:/[ab]/.test(x)?{type:'swap',index:'ab'.indexOf(x)}:{type:'play',index:i%6,boost:i>=6}
  assert.ok(C.act(b,act).length)
 }
 assert.equal(b.round,3)
 const nodes=[]
 function visit(b){
  const index=nodes.length
  const v=C.view(b)
  const n={hp:v.player.hp,enemy:v.enemy.hp,charge:v.enemy.charge,shield:v.enemy.shield,
   energy:v.player.energy,turn:v.turn,foe:v.intent?.name||'',hue:v.intent?.element||'',
   cards:v.hand.map(card),winner:v.winner||'',moves:[],swap:-1}
  nodes.push(n)
  if(v.phase==='done')return index
  assert.equal(v.phase,'play')
  for(let i=0;i<v.hand.length;i++)for(const boost of v.player.energy===3?[false,true]:[false]){
    const copy=structuredClone(b)
    request=null
    const hit=C.act(copy,{type:'play',index:i,boost}).find(x=>x.type==='clash')
    assert.ok(hit&&request)
    const frame=request
    const target=visit(copy)
    n.moves.push({index:i,boost,target,frame})
  }
  if(canSwap&&v.canSwap){
    assert.equal(v.hand.length,1)
    const copy=structuredClone(b)
    assert.ok(C.act(copy,{type:'swap',index:0}).length)
    n.swap=visit(copy)
  }
  return index
 }
 visit(b)
 cases.push({name,stage,team,boss:C.stages[stage-1].name,nodes})
}
build('三拍翻盘',10,'tide',[1,2],48,'53Ca-+6B4+6',false)
build('一血换牌',25,'oath',[3,2],146,'543C+b2D32+4A2',true)
writeFileSync(new URL('godot/native/hands.json',import.meta.url),JSON.stringify(cases))
console.log(cases.map(c=>[c.name,c.nodes.length,c.nodes.filter(n=>n.winner==='player').length]))
