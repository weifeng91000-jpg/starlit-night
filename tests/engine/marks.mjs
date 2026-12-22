// Successful public hands in the 30 regular battles. The browser fixture
// and CLI runs have no access to any personal save or random source.
export const cases=[
  [12,'dawn',3497967131],[12,'cinder',454144459],[12,'cinder',1903966801],[12,'cinder',2956433707],[13,'dawn',309966471],
  [12,'tide',1163755659],[12,'tide',2414900283],[13,'tide',1617900118],[12,'tide',622222235],[13,'tide',4120189366],
  [12,'wing',3124511483],[13,'wing',2327511318],[13,'wing',4174689096],[13,'tide',2980333495],[23,'wing',4032800401],
  [12,'glass',790300011],[12,'glass',2041444635],[23,'glass',3491266977],[23,'wing',2892944530],[12,'glass',1499911211],
  [12,'oath',2751055835],[12,'oath',4002200459],[12,'oath',958377787],[12,'oath',2209522411],[12,'oath',3460667035],
  [13,'nova',2663666870],[13,'nova',3914811494],[13,'oath',3316489047],[12,'nova',4170278235],[13,'oath',1523810999],
]
export function compete(C,st,n){
  const p=st.campaign
  const [pair,deck,seed]=cases[n-1]
  p.team=String(pair).split('').map(Number)
  p.deck=deck
  const xp=(n-1)*45+Math.floor((n-1)/5)*25
  const level=id=>1+Math.floor((xp-(id===3?135:0))/100)
  const b=C.challenge(st,n,level,seed)
  if(!b)throw Error('不可开始挑战 '+n)
  while(b.phase!=='done'){
    const a=b.phase==='round'?{type:'next'}:C.hint(b)
    if(!C.act(b,a).length)throw Error('指令未执行 '+n)
  }
  return b
}
