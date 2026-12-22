// Run after build:campaign. Inputs are public commands, not a stored draw order.
import assert from 'node:assert/strict'
globalThis.window = {}
await import('./campaign.js')
await import('./runtime.js')
const C = window.Campaign
const K = window.StarRuntime.chronicle
delete globalThis.window

const account = (team = [1, 2], deck = 'tide', cleared = 9) => ({
  campaign: { ...C.initial(), team, deck, cleared },
  pool: { owned: [1, 2, 3] },
})
function play(b, line) {
  for (const c of line) {
    const action =
      c === '+'
        ? { type: 'next' }
        : c === '-'
          ? { type: 'pass' }
          : /[a-f]/.test(c)
            ? { type: 'swap', index: 'abcdef'.indexOf(c) }
            : { type: 'play', index: '123456ABCDEF'.indexOf(c) % 6, boost: /[A-F]/.test(c) }
    assert.ok(C.act(b, action).length, c)
  }
  return b
}
const start = () =>
  play(
    C.challenge(account(), 10, () => 3, 3048968101),
    '63A+4D2a-+3Ed'
  )
function verify(b, plan) {
  const v = C.view(b)
  const first = C.preview(b, plan.index, plan.boost)
  assert.equal(first.winner, null)
  const remaining = v.stage.cards.slice()
  for (const id of [...C.review(b).map((f) => f.intent.id), v.intent.id]) {
    const i = remaining.findIndex((c) => c.id === id)
    assert.ok(i >= 0)
    remaining.splice(i, 1)
  }
  const side = (s, c) => ({ ...s, maxHp: 26, last: c.element })
  const next = {
    ...v,
    turn: 4,
    hand: v.hand.filter((_, i) => i !== plan.index),
    player: side(first.player, v.hand[plan.index]),
    enemy: side(first.enemy, v.intent),
  }
  const finish = next.hand.findIndex((c) => c.id === plan.closing.id)
  assert.ok(finish >= 0)
  for (const intent of remaining) {
    const result = C.rehearse({ ...next, intent }, finish, plan.closing.boost)
    assert.equal(result.winner, 'player', intent.name)
  }
  return remaining.map((c) => c.name)
}

const saved = start()
assert.deepEqual(
  C.view(saved).hand.map((c) => c.name),
  ['白浪', '珍珠水幕', '听潮', '追星连珠']
)
const loss = play(start(), '4A')
assert.equal(C.view(loss).winner, 'enemy')
const frames = C.review(loss),
  original = structuredClone(frames)
const plan = C.closingReview(frames)
assert.deepEqual(
  [plan.kind, plan.position, plan.round, plan.turn, plan.index, plan.boost],
  ['closing', 8, 3, 3, 2, false]
)
assert.deepEqual(plan.closing, { id: 'h14', boost: false })
assert.match(plan.text, /听潮.*追星连珠/)
assert.deepEqual(verify(saved, plan).sort(), ['盐雾', '盐雾', '含珠', '溺歌', '月井'].sort())
assert.deepEqual(frames, original)
assert.equal(C.view(play(start(), '33')).winner, 'player')
// A change in our third play can alter the reply. Never reuse the old intent.
assert.equal(C.review(loss).at(-1).intent.name, '月井')
assert.equal(C.review(play(start(), '33')).at(-1).intent.name, '盐雾')
const noTrace = structuredClone(loss)
delete noTrace.trace
assert.equal(C.closingReview(C.review(noTrace)), null)
assert.equal(C.closingReview(null), null)
assert.equal(C.closingReview(frames.slice(0, -1)), null)
assert.equal(C.closingReview(C.review(play(start(), '33'))), null)
// 第三局第 2 拍丢失，不能跨缺口拼出可复盘的收尾。缺一整个让局则合法。
const broken = frames.filter((_, i) => i !== plan.position - 1)
assert.equal(C.closingReview(broken), null)
assert.equal(C.closeTable(broken, plan.position - 1, plan.index, plan.boost), null)
const mixed = structuredClone(frames)
mixed[0].tier = 'spar'
assert.equal(C.closingReview(mixed), null)
assert.equal(C.closeTable(mixed, plan.position, plan.index, plan.boost), null)
// 交锋停在第三拍后主动让掉，保留手动推演，不输出虚构的第四拍失利。
const conceded = play(start(), '4-')
assert.equal(conceded.reason, '我方让局')
const partial = C.review(conceded)
assert.equal(C.closingReview(partial), null)
assert.deepEqual(C.closeTable(partial, plan.position, plan.index, plan.boost),
                 C.closeTable(frames, plan.position, plan.index, plan.boost))
// 第一局敌方让局，第二局我方一张未出即让局。第三局照常手动试算，不能读下一拍。
const skipped = play(C.challenge(account([1, 2], 'dawn', 30), 6, () => 3, 8), '53A')
assert.equal(skipped.reason, '敌方让局')
const firstRound = C.review(skipped)
assert.equal(K.hinge(firstRound, false, C.rehearse), null)
assert.equal(C.closingReview(firstRound), null)
const resumed = C.review(play(skipped, '+-+212'))
assert.deepEqual(resumed.map(f => f.round), [1,1,1,3,3,3])
const future = new Proxy(resumed, { get(rows, key) {
  if (key === '3') assert.fail('手动推演不能读取之后的牌')
  return rows[key]
} })
for (const [rows, i] of [[future, 2], [resumed, 5]]) {
  const f = rows[i]
  assert.ok(C.closeTable(rows, i, f.index, f.boost)?.replies.length)
}
console.log('两拍复盘通过，末拍覆盖公开配方中的全部 5 张牌，旧战报缺失时安全跳过。')

function live(b) {
  const copy = structuredClone(b)
  const hint = C.hint(b)
  assert.equal(hint.type, 'play')
  assert.ok(hint.closing)
  assert.ok(hint.text.length <= 25)
  verify(b, hint)
  assert.deepEqual(b, copy)
  const countOnly = (xs) =>
    new Proxy(
      { length: xs.length },
      {
        get(obj, key) {
          assert.equal(key, 'length', '不能读取暗牌')
          return obj.length
        },
      }
    )
  const masked = {
    ...b,
    player: { ...b.player, pile: countOnly(b.player.pile) },
    enemy: { ...b.enemy, hand: countOnly(b.enemy.hand), pile: countOnly(b.enemy.pile) },
  }
  Object.defineProperty(masked, 'seed', {
    get() {
      assert.fail('不能读取随机种子')
    },
  })
  assert.deepEqual(C.hint(masked), hint)
  return hint
}
const line = live(saved)
assert.equal(line.index, plan.index)
assert.deepEqual(line.closing, plan.closing)
const p = account()
C.challenge(p, 10, () => 3, 3048968101)
play(p.campaign.battle, '63A+4D2a-+3Ed')
const loaded = C.normalize(structuredClone(p.campaign), p.pool.owned, p)
assert.deepEqual(loaded, p.campaign)
assert.deepEqual(C.hint(loaded.battle), line)
const last = play(
  C.challenge(account([1, 2], 'wing', 14), 15, () => 3, 4062801723),
  '443+E5a'
)
assert.equal(live(last).boost, true)
const spar = C.rival.open(account([1, 2], 'tide', 5), 3, 'spar', 1508362416)
assert.equal(live(play(spar.battle, '2542+a4B3-+4C')).closing.boost, true)
const night = account([2, 3], 'wing', 15)
const run = C.relay.open(night, () => 3, 2611201960)
const watch = play(C.relay.pick(run, 0), '65')
assert.equal(live(watch).closing.id, 'h25')
const old = structuredClone(watch)
delete old.ticketVersion
assert.equal(C.hint(old).closing, undefined)
const crown = C.rival.open(account([2, 3], 'wing', 10), 8, 'crown', 1274800868)
assert.equal(C.hint(play(crown.battle, '25C2+E4Bb1+C3')).closing, undefined)
const first = play(
  C.challenge(account([1, 2], 'wing', 13), 14, () => 3, 1465024971),
  '64'
)
assert.equal(C.hint(first).closing, undefined)
// 落后一局时提示第一张即可。末拍仍由玩家判断，扳平后还有决胜局。
{
  const b = play(C.challenge(account([1, 2], 'dawn'), 10, () => 3, 3669635488), '53Ac-+6C')
  assert.deepEqual([b.player.wins, b.enemy.wins], [0, 1])
  const hint = live(b)
  assert.equal(C.view(b).hand[hint.index].id, 'dawn3')
  assert.match(hint.text, /本局/)
  assert.doesNotMatch(hint.text, /本场|追星连珠/)
  assert.ok(C.act(b, hint).length)
  assert.equal(b.phase, 'play')
  assert.ok(C.act(b, C.hint(b)).length)
  assert.deepEqual([b.phase, b.player.wins, b.enemy.wins], ['round', 1, 1])
}
// 前三关只对第一次挑战补充同类判断。缺少起始进度或已通关的旧局不改提示。
{
  const debut = (seed, path) => play(C.challenge(account([1, 2], 'dawn', 2), 3, () => 1, seed), path)
  const stuck = debut(4290997462, '1111+1111+111')
  assert.equal(stuck.version, 1)
  assert.match(C.hint(stuck).text, /战报/)
  assert.equal(C.hint(debut(1821007414, '111+111')).type, 'swap')
  const close = debut(1061111258, '1111+11')
  assert.match(live(close).text, /扳回本局/)
  for (const startCleared of [undefined, 30]) {
    assert.equal(C.hint({ ...stuck, startCleared }).type, 'swap')
    assert.equal(C.hint({ ...close, startCleared }).closing, undefined)
  }
}
console.log('两拍提示通过，普通、切磋、巡夜、历史票据、冠军、读档与暗牌隔离。')
{
  const graphics={button:(cmd,title,css,attrs)=>`<button data-ft="${cmd}" class="${css}" ${attrs||''}>${title}</button>`,
    colors:{水:'sky',月:'purple',火:'red',风:'green',光:'gold'},art:()=>'',mark:()=>'',stats:()=>'',icon:()=>''}
  const {position:p,index,boost,closing}=plan
  const probe=(n,spend)=>C.closeTable(frames,p,n,spend)
  const last=probe(index,boost)
  assert.deepEqual(last.replies.map(c=>c.name).sort(),['盐雾','含珠','溺歌','月井'].sort())
  assert.deepEqual(last.hand.map(c=>c.name),['白浪','珍珠水幕','追星连珠'])
  assert.deepEqual([last.player.hp,last.enemy.hp],[14,24])
  const noLeak=frames.slice(0,p+1)
  assert.deepEqual(last,C.closeTable(noLeak,p,index,boost))
  assert.equal(C.closeTable(null,p,index,boost),null)
  assert.equal(C.closeTable(frames,p+1,0,false),null)
  const single=K.open(frames[p],p,frames.length,C.rehearse,graphics)
  single.select('follow')
  assert.equal(single.paired,false)
  assert.doesNotMatch(single.render(),/推演末拍/)
  const runner=K.open(frames[p],p,frames.length,C.rehearse,graphics,{probe,prefer:closing})
  runner.select(String(index))
  assert.match(runner.render(),/末拍接「追星连珠」.*全部 4 种/)
  runner.select('follow')
  assert.equal(runner.paired,true)
  for(let i=0;i<last.replies.length;i++){
    runner.select('foe'+i)
    const html=runner.render()
    assert.match(html,/能赢 4 \/ 4 种/)
    assert.ok(html.includes('对阵 · '+last.replies[i].name)||html.includes('对阵 · ✦'+last.replies[i].name))
  }
  runner.select('end0')
  assert.doesNotMatch(runner.render(),/能赢 4 \/ 4 种/)
  runner.select('prev')
  runner.select('actual')
  assert.doesNotMatch(runner.render(),/末拍接「追星连珠」/)
  assert.deepEqual(frames,original)
  console.log('从第三拍续推四种敌方来招，切回原手牌与视图通过。')
}
