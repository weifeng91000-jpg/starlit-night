// node test-archive.mjs · Node.js 22.15+，无浏览器、真实存档文件或第三方包。
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { registerHooks } from 'node:module'

globalThis.window = {}
await import('./archive.js')
await import('./summon.js')
await import('./campaign.js')
const { Archive: A, Pool, Campaign: C } = window
delete globalThis.window

const clone = (x) => JSON.parse(JSON.stringify(x))
const bare = () => A.read(JSON.stringify({ v: 2, pool: Pool.initial() })).state
function roundTrip(st) {
  const original = JSON.stringify(st)
  const packed = A.pack(st)
  assert.equal(typeof packed, 'string')
  const { state, warnings, summary } = A.read(packed)
  assert.deepEqual(warnings, [])
  assert.deepEqual(state, JSON.parse(original))
  assert.equal(JSON.stringify(st), original)
  assert.equal(A.pack(state), packed)
  assert.equal(summary.tickets, state.pool.tickets)
  assert.equal(summary.owned, state.pool.owned.length)
  assert.equal(summary.draws, state.pool.draws)
  assert.equal(summary.version, 2)
  if (state.campaign) assert.deepEqual(C.normalize(state.campaign, state.pool.owned, state), state.campaign)
  return state
}

// 复用现有回归游戏内存中的保存回调。只在本次 Node 进程内挂接测试文件，绝不修改游戏文件。
// 主线直接检查原始 v2 快照。界面独测只提供了分区数据，这里为其补上其余分区的初始值。
const counts = {},
  snapshots = {},
  failures = []
const phases = new Set(),
  pages = new Set(),
  rewardPages = new Map(),
  towerPages = {}
const initial = bare()
globalThis.scarletArchiveCheckpoint = (kind, raw) => {
  counts[kind] = (counts[kind] || 0) + 1
  try {
    const data = JSON.parse(raw)
    let st = data
    if (kind === 'night') st = { ...initial, afterhours: data }
    if (kind === 'frontier') st = { ...initial, ...data, pool: { ...Pool.initial(), ...data.pool } }
    const result = roundTrip(st)
    if (kind === 'story' || kind === 'motion') {
      assert.deepEqual(A.read(raw).state, result)
      for (const r of Object.values(st.runs)) {
        phases.add(r.phase)
        pages.add(r.page)
        if (r.phase === 'reward' && !rewardPages.has(r.id)) rewardPages.set(r.id, st)
      }
      if (st.endings[22]) (towerPages[kind] ??= new Set()).add(st.endings[22].page)
      if (Object.keys(st.endings).length === 10) snapshots[kind] = st
      if (Object.keys(st.letters).length === 14) snapshots.wardrobe = st
    }
    if (kind === 'frontier' && st.campaign?.cleared === 30) snapshots.frontier = st
    if (
      kind === 'night' &&
      Object.values(data).every((slot) => Object.keys(slot.album).length === 3) &&
      Object.keys(data).length === 3
    )
      snapshots.night = st
    return JSON.stringify(result)
  } catch (error) {
    // 主控会容忍写入失败。记录首个错误，结束后让整个测试显式失败。
    if (!failures.some((f) => f.kind === kind)) failures.push({ kind, n: counts[kind], error })
    return raw
  }
}
// 沿用主控回归的内存界面，验证预览与写入分离，自动备份可以真正还原。
globalThis.scarletSettingsProbe = ({ G, sandbox, qs, state }) => {
  sandbox.Campaign = C
  G.home()
  G.options(2)
  const previous = state()
  const storage = sandbox.localStorage
  const backup = () => storage.getItem('starnight.scarlet.3d.v1.before-import')
  const before = backup()
  const panel = qs('#panel').querySelector('.pref-root')
  const click = (pref) => panel.onclick({ target: { closest: () => ({ dataset: { pref } }) } })
  const paste = (txt) => {
    click('paste')
    panel.querySelector('.pf-raw').value = txt
    click('read')
  }
  const message = () => panel.querySelector('.pf-message').textContent
  const preview = () => panel.querySelector('.pf-view').innerHTML
  const next = clone(previous)
  next.featured = 2
  next.pool.quick = true
  next.sound = { music: 0.38, effects: 0.68 }
  next.campaign = C.initial()
  C.start(next.campaign, 1, [1, 2], 'dawn', next.pool.owned, 42)
  const packed = A.pack(next)
  paste('{"badvalue":"<img>"}')
  assert.match(message(), /异常/)
  click('apply')
  assert.deepEqual(state(), previous)
  const wrongBranch = clone(snapshots.story)
  wrongBranch.endings[22].page = 18
  paste(JSON.stringify(wrongBranch))
  assert.match(message(), /主线/)
  click('apply')
  assert.deepEqual(state(), previous)
  assert.equal(backup(), before)
  const other = clone(next)
  other.campaign.battle.enemy.pile[0] = 'dragon5'
  assert.equal(C.normalize(other.campaign, other.pool.owned).battle, null)
  assert.throws(() => A.pack(other), /远征/)
  paste(JSON.stringify(other))
  assert.match(message(), /远征/)
  click('apply')
  assert.deepEqual(state(), previous)
  // 未出牌时不能有上张元素。已经打过牌的精确元素再由预览中的规则引擎核验。
  const impossible = clone(next)
  impossible.campaign.battle.player.last = '月'
  assert.throws(() => A.pack(impossible), /远征/)
  paste(JSON.stringify(impossible))
  assert.match(message(), /远征/)
  const wrongLast = clone(next)
  const played = wrongLast.campaign.battle
  C.act(played, {type:'play', index:0})
  played.player.last=played.player.last==='月'?'风':'月'
  paste(A.pack(wrongLast))
  assert.match(message(), /战斗/)
  click('apply')
  assert.deepEqual(state(), previous)
  paste(packed)
  assert.match(preview(), /璃歌/)
  assert.match(preview(), /第 1 关/)
  click('cancel')
  click('apply')
  assert.deepEqual(state(), previous)
  assert.equal(backup(), before)
  // 模拟浏览器拒绝写入，备份与活动存档原样保留。
  const save = storage.setItem
  storage.setItem = () => {
    throw Error('QuotaExceededError')
  }
  try {
    paste(packed)
    click('apply')
    assert.match(message(), /存储空间/)
    assert.deepEqual(state(), previous)
    assert.equal(backup(), before)
  } finally {
    storage.setItem = save
  }
  paste(packed)
  click('apply')
  assert.deepEqual(state(), next)
  assert.deepEqual(A.read(backup()).state, previous)
  G.options(2)
  click('undo')
  assert.match(preview(), /确认还原/)
  assert.deepEqual(state(), next)
  click('apply')
  assert.deepEqual(state(), previous)
  assert.deepEqual(A.read(backup()).state, next)
  const reserve = clone(previous)
  reserve.campaign = { ...C.initial(), cleared: 9 }
  if (!reserve.pool.owned.includes(7)) reserve.pool.owned.push(7)
  reserve.trained[7] = 1
  assert.ok(C.equipReserve(reserve, 7))
  const battle = C.start(reserve.campaign, 10, [1, 2], 'tide', reserve.pool.owned, 1, undefined, reserve)
  assert.ok(C.act(battle, C.hint(battle)).length)
  G.options(2)
  const forged = clone(reserve)
  forged.campaign.battle.reserve = 6
  paste(JSON.stringify(forged))
  assert.match(message(), /远征/)
  click('apply')
  assert.deepEqual(state(), previous)
  assert.deepEqual(A.read(backup()).state, next)
  paste(A.pack(reserve))
  assert.match(preview(), /第 10 关/)
  click('apply')
  assert.deepEqual(state(), reserve)
  G.options(2)
  click('undo')
  click('apply')
  assert.deepEqual(state(), previous)
  assert.deepEqual(A.read(backup()).state, reserve)
  console.log('主控设置回归通过。已验证预览取消、错页结局与损坏牌库拦截、写入失败、援护战斗导入和还原备份。')
}
const jobs = [
  ['story', 'test-story.mjs', /saved\s*=\s*v\b/, 'saved = globalThis.scarletArchiveCheckpoint("story", v)'],
  [
    'frontier',
    'test-frontier.mjs',
    /saved\s*=\s*JSON\.stringify\(st\)/,
    'saved = globalThis.scarletArchiveCheckpoint("frontier", JSON.stringify(st))',
  ],
  [
    'night',
    'test-afterhours.mjs',
    /save:\s*\(\)\s*=>\s*writes\+\+/,
    'save: () => { writes++; globalThis.scarletArchiveCheckpoint("night", JSON.stringify(st.afterhours)) }',
  ],
]
// 源码整包可以独立测试。若工作区还有上一版本，再加载它自己的测试生成旧版真实快照。
if (!process.argv.includes('--standalone') && existsSync(new URL('../scarlet-motion/test-story.mjs', import.meta.url)))
  jobs.push([
    'motion',
    '../scarlet-motion/test-story.mjs',
    /saved\s*=\s*v\b/,
    'saved = globalThis.scarletArchiveCheckpoint("motion", v)',
  ])
try {
  for (const [kind, name, pattern, replacement] of jobs) {
    const target = new URL(name, import.meta.url).href
    const hook = registerHooks({
      load(url, context, nextLoad) {
        const loaded = nextLoad(url, context)
        if (url !== target) return loaded
        const source = Buffer.from(loaded.source).toString('utf8')
        assert.match(source, pattern)
        const probe = kind === 'story' ? '\nglobalThis.scarletSettingsProbe({G,sandbox,qs,state})\n' : ''
        return { ...loaded, source: source.replace(pattern, replacement) + probe }
      },
    })
    try {
      await import(target)
    } finally {
      hook.deregister()
    }
    assert.ok(counts[kind] > 20, kind)
  }
} finally {
  delete globalThis.scarletArchiveCheckpoint
  delete globalThis.scarletSettingsProbe
}
if (failures.length) {
  for (const fail of failures) console.error(fail.kind, fail.n, fail.error)
  throw new Error('保存回调中的存档往返校验失败')
}
assert.deepEqual([...phases].sort(), ['assist', 'battle', 'end', 'prep', 'read', 'reward'])
assert.ok(pages.size >= 30)
assert.ok(snapshots.story && snapshots.wardrobe && snapshots.frontier && snapshots.night)
assert.equal(rewardPages.size, 3)
for (const kind of ['story', 'motion']) if (counts[kind]) assert.deepEqual([...towerPages[kind]].sort(), [24, 25])
console.log('真实游戏回调生成的存档逐次通过', counts, '主线页数', pages.size)

// 固化旧版的关键字段。单独发布源码时同样验证旧数据、武器试炼领奖和剧情记录。
const legacy = {
  v: 2,
  featured: 3,
  music: false,
  quiet: false,
  pool: {
    tickets: 1,
    owned: [1, 2, 4],
    copies: {},
    draws: 1,
    rates: { UR: 5, SSR: 30, SR: 65 },
    srStreak: 0,
    noUR: 0,
    history: [{ id: 4, rank: 'UR', fresh: true, no: 1 }],
  },
  trained: { 4: 1 },
  xp: { 4: 50 },
  bonds: { 3: 3 },
  battles: {},
  dawns: {},
  moves: {},
  visits: { 36: { id: 3, echo: null, flags: {}, venue: 0, support: 0, last: 0 } },
  endings: {},
  viewed: {},
  branches: {},
  outfits: { 3: 'field' },
  letters: { '3-field-1': true },
  lastNote: { 3: { look: 'field', route: 1 } },
  runs: {
    3: {
      id: 3,
      page: 36,
      pos: 2,
      phase: 'read',
      flags: {},
      picked: {},
      history: [
        ['旁白', '绯雪从石狐背后跳下来，把两根红线藏进拳头里。她穿了一身不常见的白底浴衣，腰间那只樱花铃铛却还是出任务时那只。'],
        ['绯雪', '老规矩。牵到跟我相连的那根，你就得陪我看完烟花。'],
      ],
      support: 0,
      venue: 0,
      last: 0,
    },
  },
}
const fromMotion = A.read('\ufeff ' + JSON.stringify(legacy) + '\n')
assert.equal(fromMotion.warnings.length, 1)
assert.deepEqual(fromMotion.state, legacy)
assert.deepEqual(roundTrip(fromMotion.state), legacy)
assert.equal(fromMotion.summary.name, '绯雪')
assert.equal(fromMotion.summary.featured, 3)
assert.equal(fromMotion.state.sound, undefined)
assert.equal(fromMotion.state.pool.quick, undefined)
assert.equal(bare().music, true)
assert.equal(bare().quiet, false)
assert.equal(bare().pool.tickets, 1)
assert.equal(A.read(A.pack(bare())).summary.name, '紫弦')

// 把各界面实测的进度并存于一份档案，正式抽卡跨越两类保底和最近四十抽的截断点。
const full = clone(snapshots.story)
for (const key of ['letters', 'lastNote', 'outfits']) full[key] = clone(snapshots.wardrobe[key])
Object.assign(full, {
  featured: 2,
  campaign: clone(snapshots.frontier.campaign),
  afterhours: clone(snapshots.night.afterhours),
  sound: { music: 0, effects: 1 },
  logbook: [1, 7, 64],
  cinema: [2, 4],
  puzzles: [18, 1, 9],
  trained: { 1: 1, 3: 1, 4: 1, 6: true, 8: 1 },
})
full.pool.quick = true
full.pool.tickets += 70
full.pool.rates = { UR: 0, SSR: 0, SR: 100 }
const rolls = Pool.draw(full.pool, 59, () => 0.28)
assert.equal(rolls.length, 59)
assert.ok(rolls.some((r) => r.pity === 'UR') && rolls.some((r) => r.pity === 'SSR+'))
assert.equal(full.pool.history.length, 40)
assert.equal(full.pool.noUR, 19)
assert.equal(full.pool.srStreak, 9)
const restored = roundTrip(full)
const packed = A.pack(full)
assert.deepEqual(A.read('\ufeff\n' + packed + '\n').summary, {
  version: 2,
  featured: 2,
  name: '璃歌',
  cleared: 30,
  battle: full.campaign.battle?.stageId || 0,
  owned: 8,
  tickets: full.pool.tickets,
  draws: full.pool.draws,
  endings: 10,
  letters: 14,
  night: 9,
})
assert.deepEqual(Pool.odds(restored.pool), { UR: 100, SSR: 0, SR: 0 })
const future = clone(full)
assert.deepEqual(
  Pool.draw(restored.pool, 10, () => 0.61),
  Pool.draw(future.pool, 10, () => 0.61),
)
assert.deepEqual(roundTrip(restored), future)
assert.equal(A.pack(full), packed)
const duplicate = { ...full, logbook: [1, 1, 7, 64, 7], cinema: [2, 4, 4], puzzles: [18, 1, 18, 9, 9] }
const merged = A.read(JSON.stringify(duplicate))
assert.deepEqual(merged.state, full)
assert.equal(merged.warnings.length, 4)
assert.equal(duplicate.logbook.length, 5)
console.log('新旧档合并场景通过。保留 10 个主线结局、9 个夜游结局、14 封私笺、30 关、试炼、音量及下次保底。')

// 每一步都真的换成档案恢复的对象。另用一场不间断的同种子比赛作对照。
let active,
  completed,
  steps = 0
function match(st, id, deck, seed, expectedTickets, expectedNew = []) {
  const tickets = st.pool.tickets
  const control = C.start(st.campaign, id, [1, 2], deck, st.pool.owned, seed, undefined, st)
  assert.ok(control)
  if (!active) active = clone(st)
  const firstStep = steps
  let loaded = roundTrip(st)
  while (control.phase !== 'done') {
    assert.ok(++steps - firstStep <= 20)
    const b = loaded.campaign.battle
    assert.deepEqual(C.view(b), C.view(control))
    const action = C.hint(b)
    assert.deepEqual(action, C.hint(control))
    assert.deepEqual(C.act(b, action), C.act(control, action))
    assert.deepEqual(b, control)
    loaded = roundTrip(loaded)
  }
  completed = clone(loaded)
  const p = loaded.campaign
  const receipt = C.finish(p)
  assert.equal(receipt.win, true)
  assert.equal(receipt.tickets, expectedTickets)
  assert.deepEqual((receipt.newTactics || []).map((c) => c.id).sort(), expectedNew)
  loaded.pool.tickets += receipt.tickets
  for (const card of receipt.newTactics || []) loaded.bonds[card.hero] = (loaded.bonds[card.hero] || 0) + 2
  assert.equal(C.finish(p), null)
  const saved = roundTrip(loaded)
  assert.equal(C.finish(saved.campaign), null)
  assert.equal(saved.pool.tickets, tickets + expectedTickets)
  assert.deepEqual(saved.campaign.earned, p.earned)
  const replaced = clone(saved)
  replaced.campaign.battle = completed.campaign.battle
  assert.equal(C.normalize(replaced.campaign, replaced.pool.owned).battle, null)
  assert.throws(() => A.read(JSON.stringify(replaced)), /远征/)
  return saved
}
let tactics = { ...bare(), campaign: C.initial(), letters: { '1-field-0': true, '2-night-1': true }, bonds: { 1: 3, 2: 3 } }
assert.ok(C.equip(tactics, 1, 'echo') && C.equip(tactics, 2, 'echo'))
tactics = match(tactics, 1, 'dawn', 130, 1, ['s1e', 's2e'])
assert.deepEqual(tactics.bonds, { 1: 5, 2: 5 })
tactics = match(tactics, 1, 'dawn', 130, 0)
assert.deepEqual(tactics.bonds, { 1: 5, 2: 5 })
// 同一场实际打出两张专属牌和一张信物。保存最后一拍后恢复，只有两张专属牌能各领一次好感。
{
  let st = clone(snapshots.story)
  st.campaign = C.initial()
  const before = clone(st)
  assert.ok(C.equip(st, 1, 'echo') && C.equip(st, 2, 'echo') && C.equipRelic(st, 8))
  for (const [id, deck, seed, tickets] of [
    [1, 'dawn', 130, 1],
    [1, 'dawn', 130, 0],
    [5, 'cinder', 131, 3],
    [5, 'cinder', 131, 1],
  ]) {
    if (id === 5 && st.campaign.cleared === 1) st.campaign.cleared = 4
    st = match(st, id, deck, seed, tickets, tickets === 1 && id === 1 ? ['s1e', 's2e'] : [])
    for (const card of ['s1e', 's2e', 'r8']) assert.ok(completed.campaign.battle.player.used.includes(card))
    assert.deepEqual([...st.campaign.earned].sort(), ['s1e', 's2e'])
    for (const n of [1, 2]) assert.equal(st.bonds[n], (before.bonds[n] || 0) + 2)
  }
  assert.equal(st.pool.tickets, before.pool.tickets + 5)
  for (const key of ['moves', 'endings', 'dawns', 'battles', 'letters']) assert.deepEqual(st[key], before[key])
}
// 五名援护各自打一场首通、一场复战。所选种子都实际打出了援护牌。
for (const [id, seed] of [[4, 4], [5, 7], [6, 0], [7, 1], [8, 1]]) {
  const st = { ...bare(), campaign: { ...C.initial(), cleared: 9 } }
  st.pool.owned.push(id)
  st.trained[id] = id % 2 ? true : 1
  assert.ok(C.equipReserve(st, id))
  const first = match(st, 10, 'tide', seed, 3)
  const again = match(first, 10, 'tide', seed, 1)
  const end = completed.campaign.battle
  assert.ok(end.player.used.includes(C.reserveCard(id).id))
  assert.equal(end.reserve, id)
  assert.equal(again.campaign.reserve, id)
  assert.deepEqual(again.campaign.team, [1, 2])
  assert.equal(again.campaign.earned, undefined)
  assert.equal(again.pool.tickets, st.pool.tickets + 4)
  assert.deepEqual(again.trained, st.trained)
}
// 六位首领各打一场首通和一场复战。每场都从结算前恢复，并把旧终局重新挂回已结算进度。
for (const [id, deck, seed] of [
  [5, 'cinder', 0x9e3779b9],
  [10, 'tide', 1],
  [15, 'wing', 1],
  [20, 'glass', 3],
  [25, 'oath', 3],
  [30, 'nova', 2],
]) {
  const fresh = { ...bare(), campaign: { ...C.initial(), cleared: id - 1 } }
  const boss = match(fresh, id, deck, seed, 3)
  const replay = match(boss, id, deck, seed, 1)
  assert.equal(replay.campaign.cleared, id)
  assert.equal(replay.pool.tickets, fresh.pool.tickets + 4)
}
// 早期战局没有序号。已经通关的首领仍然只发复战奖励，结算后不能再挂回旧副本。
{
  const old = clone(completed)
  delete old.campaign.sequence
  delete old.campaign.battle.sequence
  delete old.campaign.battle.startCleared
  const snapshot = clone(old.campaign.battle)
  const restored = A.read(A.pack(old)).state
  assert.deepEqual(restored, old)
  const p = (restored.campaign = C.normalize(restored.campaign, restored.pool.owned))
  assert.equal(p.sequence, 0)
  assert.equal(C.finish(p).tickets, 1)
  assert.equal(C.finish(p), null)
  p.battle = snapshot
  assert.equal(C.finish(p), null)
  assert.throws(() => A.read(JSON.stringify(restored)), /远征/)
}
assert.equal(A.read(A.pack(active)).summary.battle, 1)
console.log('逐拍导入远征', steps, '次，战局、意图、提示和结果一致。六位首领首通、复战、无序号旧终局和专属牌均按次结算。')

// 所有错误都应使用简短的中文说明，不能把文件里的未受信任文字带到用户界面。
let blocked = 0
function reject(text, reason = /[\u4e00-\u9fff]/) {
  assert.throws(
    () => A.read(text),
    (err) => err instanceof Error && err.message.length <= 64 && !/[<>&]|badvalue/i.test(err.message) && reason.test(err.message),
  )
  blocked++
}
function badValue(st, path, value) {
  const other = clone(st)
  const names = path.split('.')
  const end = names.pop()
  let obj = other
  for (const item of names) obj = obj[item]
  obj[end] = value
  reject(JSON.stringify(other))
}

// Verify an entire duel, including an early pass and a retained full gauge.
// Old high-stage v1 saves must remain playable, with no implicit migration.
for (const legacy of [true,false]) {
  const data = {...bare(), campaign:{ ...C.initial(),cleared:3 }}
  const b = legacy ? C.start(data.campaign,4,[1,2],'dawn',data.pool.owned,3,undefined,data)
                   : C.challenge(data,4,()=>3,3)
  roundTrip(data)
  assert.equal(b.version,legacy?1:2)
  if (legacy) {
    badValue(data,'campaign.battle.player.energy',0)
    badValue(data,'campaign.battle.version',2)
    continue
  }
  for (const side of ['player','enemy']){
    const path='campaign.battle.'+side+'.energy'
    for (const n of [-1,1,3,4,null,undefined,'0',true,.5]) badValue(data,path,n)
  }
  C.act(b,{type:'play',index:0})
  roundTrip(data)
  badValue(data,'campaign.battle.enemy.energy',3)
  const second = C.view(b).hand.findIndex(c=>c.element!==b.player.last)
  C.act(b,{type:'play',index:second})
  assert.equal(b.player.energy,3)
  badValue(data,'campaign.battle.player.energy',1)
  badValue(data,'campaign.battle.version',1)
  roundTrip(data)
  C.act(b,{type:'pass'})
  roundTrip(data)
  C.act(b,{type:'next'})
  const restored=roundTrip(data).campaign.battle
  assert.equal(restored.player.energy,3)
  for (const active of [restored,b]) C.act(active,{type:'play',index:1,boost:true})
  assert.deepEqual(restored,b)
  for(let i=0;b.phase!=='done';i++) {
    assert.ok(i<24)
    roundTrip(data)
    C.act(b,C.hint(b))
  }
  roundTrip(data)
}

// 正式导入导出保护原文件。即时编队的 normalize 只移除有冲突的选择或战局。
function invalidExpedition(source, edit) {
  const bad = clone(source)
  edit(bad.campaign, bad.campaign.battle, bad)
  const before = JSON.stringify(bad)
  reject(before, /远征/)
  assert.throws(() => A.pack(bad), /远征/)
  assert.equal(JSON.stringify(bad), before)
  const clean = C.normalize(bad.campaign, bad.pool.owned, bad)
  assert.equal(clean.cleared, bad.campaign.cleared)
  assert.equal(clean.sequence, bad.campaign.sequence)
  return clean
}
{
  const st = { ...bare(), campaign: { ...C.initial(), cleared: 5 } }
  st.pool.tickets = 5
  assert.deepEqual(Pool.draw(st.pool, 4, () => 0.6).map((r) => r.id), [7, 7, 7, 7])
  st.trained[7] = 0
  st.xp[7] = 9
  assert.equal(C.equipReserve(st, 7), false)
  st.xp[7]++
  assert.ok(C.equipReserve(st, 7))
  roundTrip(st)
  for (const edit of [
    (p) => { p.cleared = 4 },
    (p) => { p.team = [7, 2] },
    (p, b, data) => { data.xp[7]-- },
    (p) => { p.reserve = '7' },
    (p) => { p.reserve = 3 },
    (p) => { p.reserve = 0 },
    (p) => { p.reserve = null },
  ]) assert.equal(invalidExpedition(st, edit).reserve, undefined)
  st.xp[7] = 0
  Pool.draw(st.pool, 1, () => 0.6)
  assert.equal(roundTrip(st).campaign.reserve, 7)
}
{
  const st = { ...bare(), campaign: { ...C.initial(), cleared: 9 } }
  st.pool.owned.push(4, 7)
  st.trained = { 4: 1, 7: true }
  st.battles[1] = st.dawns[1] = true
  st.endings[11] = clone(snapshots.story.endings[11])
  assert.ok(C.equipReserve(st, 7))
  const b = C.start(st.campaign, 10, [1, 2], 'tide', st.pool.owned, 1, undefined, st)
  assert.equal(b.reserve, 7)
  const changed = invalidExpedition(st, (p) => { p.team = [1, 7] })
  assert.equal(changed.reserve, undefined)
  assert.deepEqual(changed.battle, b)
  const conflict = invalidExpedition(st, (p) => { p.relic = 8 })
  assert.equal(conflict.relic, 8)
  assert.equal(conflict.reserve, undefined)
  assert.deepEqual(conflict.battle, b)
  for (const edit of [
    (p, b) => { b.team = [7, 2] },
    (p, b) => { b.reserve = 4 },
    (p, b) => { b.relic = 8 },
    (p, b) => { delete b.reserve },
    (p, b) => { b.startCleared++ },
    (p, b) => { b.sequence++ },
    (p, b) => { b.stageId = 6 },
    (p, b, data) => { data.trained[7] = false },
    (p, b, data) => { data.pool.owned.pop() },
  ]) assert.equal(invalidExpedition(st, edit).battle, null)
  // 当前队伍、装备和已开战快照分别有效时不得把当前援护回填进旧牌库。
  st.campaign.team = [7, 2]
  st.campaign.reserve = 4
  assert.deepEqual(roundTrip(st).campaign.battle, b)
  delete st.campaign.reserve
  st.campaign.relic = 8
  assert.deepEqual(roundTrip(st).campaign.battle, b)
}
// 对照所有关卡的敌牌多重集合。将余牌替换为同关卡的另一张牌，编号仍合法，张数已错。
for (const stage of C.stages) {
  const id = 4 + stage.id % 5
  const p = { ...C.initial(), cleared: Math.max(5, stage.id - 1) }
  const st = { ...bare(), campaign: p, trained: { [id]: 1 } }
  st.pool.owned.push(id)
  assert.ok(C.equipReserve(st, id))
  assert.ok(C.equip(st, 1, 'echo'))
  const deck = C.decks.filter((d) => d.unlock <= p.cleared).at(-1).id
  const b = C.start(p, stage.id, p.team, deck, st.pool.owned, stage.id, undefined, st)
  const fresh = roundTrip(st)
  assert.deepEqual(C.hint(fresh.campaign.battle), C.hint(b))
  const original = A.pack(st)
  for (const side of ['enemy', 'player']) {
    const normalized = invalidExpedition(st, (p, snap) => {
      const s = snap[side]
      s.pile[0] = s.hand.find((c) => c !== s.pile[0])
    })
    assert.equal(normalized.battle, null)
    assert.equal(normalized.reserve, id)
    assert.equal(A.pack(st), original)
  }
}
console.log('五名援护逐拍保存、资格边界与队伍切换、信物互斥、30 关双方牌库和结算去重通过。')

// 每个实际结局尝试挂到所有主线页。旧档可直接写结局号，当前两版另有北塔的两页和两位角色的共用次日页。
{
  const alternatives = { 22: [24, 25], 33: [35], 34: [35], 39: [41], 40: [41] }
  let accepted = 0
  const start = blocked
  for (const [key, ending] of Object.entries(full.endings)) {
    const id = ending.id
    const st = { ...bare(), battles: { [id]: true }, dawns: { [id]: true }, moves: { [id]: +key } }
    for (const page of pages) {
      st.endings = { [key]: { ...ending, page } }
      if (page === +key || alternatives[key]?.includes(page)) {
        const saved = roundTrip(st)
        assert.equal(saved.endings[key].page, page)
        assert.equal(C.relics(saved).options.find((o) => o.current).id, ending.venue)
        accepted++
      } else reject(JSON.stringify(st), /主线/)
    }
    st.endings = { [key]: ending }
    badValue(st, 'endings.' + key + '.id', id === 1 ? 2 : 1)
    badValue(st, 'endings.' + key + '.venue', ending.venue === 8 ? 13 : 8)
  }
  assert.equal(accepted, 16)
  console.log(
    '十个结局对照',
    pages.size,
    '个主线页，保留',
    accepted,
    '种兼容组合，拦截',
    blocked - start,
    '项错误页码、场景或角色。',
  )
}

// 已收录、阅读、回溯三类快照都应保持同一条剧情。次日页的标记决定实际显示哪段对白。
for (const [last, other] of [
  [33, '盐泉'],
  [34, '舞台'],
  [39, '月见'],
  [40, '烟花'],
]) {
  const item = full.endings[last]
  const { id, page, flags, venue, support } = item
  const scene = { id, last, flags, support, venue }
  const test = {
    ...bare(),
    battles: { [id]: true },
    visits: { [page]: scene },
    runs: { [id]: { ...scene, page, pos: 1, picked: {}, history: [], phase: 'read' } },
  }
  roundTrip(test)
  badValue(full, 'endings.' + last + '.flags.e', other)
  badValue(test, 'visits.' + page + '.flags.e', other)
  badValue(test, 'runs.' + id + '.flags.e', other)
  badValue(test, 'runs.' + id + '.last', 0)
  badValue({ ...test, visits: {} }, 'battles.' + id, false)
  badValue({ ...test, runs: {} }, 'battles.' + id, undefined)
}
for (const [id, st] of rewardPages) {
  const prefix = 'runs.' + id + '.'
  badValue(st, prefix + 'flags', {})
  badValue(st, prefix + 'support', id)
  badValue(st, prefix + 'support', 0)
  badValue(st, prefix + 'last', [0, 11, 33, 39][id])
}
badValue(full, 'visits.8.last', 11)
badValue(full, 'visits.5.flags.item', '曲')
badValue(full, 'visits.6.flags.item', '灯')
// 只改游戏内的余额、进度和收集顺序，不要求按次数推算玩法奖励。
roundTrip({
  ...bare(),
  pool: { ...Pool.initial(), tickets: 98765 },
  campaign: { ...C.initial(), cleared: 25 },
  logbook: [64, 2, 11],
  cinema: [4, 1],
  puzzles: [18, 9, 1],
})

// 直接沿用两版主线实际达成的结局，确认旧进度也能装备信物，且不会再领一次结局奖励。
for (const source of [snapshots.story, snapshots.motion].filter(Boolean)) {
  const st = clone(source)
  const saved = clone(source)
  st.campaign = C.initial()
  assert.equal(C.relics(st).selected, 0)
  assert.equal(C.relics(st).options.filter((o) => o.id && o.unlocked).length, 5)
  for (const id of [8, 13, 18, 32, 38]) {
    assert.ok(C.equipRelic(st, id))
    const b = C.start(st.campaign, 1, [1, 2], 'dawn', st.pool.owned, id, undefined, st)
    assert.equal(b.relic, id)
    const restored = roundTrip(st)
    assert.equal(C.relics(restored).selected, id)
    assert.deepEqual(C.hint(restored.campaign.battle), C.hint(b))
    badValue(st, 'campaign.battle.relic', undefined)
    badValue(st, 'campaign.battle.relic', id === 8 ? 32 : 8)
    badValue(st, 'campaign.battle.relic', 'r' + id)
    const stale = clone(st)
    const player = stale.campaign.battle.player
    for (const list of [player.hand, player.pile]) if (list.includes('r' + id)) list[list.indexOf('r' + id)] = 'dawn3'
    reject(JSON.stringify(stale), /远征/)
    assert.equal(C.normalize(stale.campaign, stale.pool.owned).battle, null)
    C.quit(st.campaign)
  }
  assert.ok(C.equipRelic(st, 0))
  if (saved.campaign) st.campaign = clone(saved.campaign)
  else delete st.campaign
  assert.deepEqual(st, saved)
}
for (const id of [8, 0, '8', 38, 99]) {
  const absent = { ...bare(), campaign: { ...C.initial(), relic: id } }
  reject(JSON.stringify(absent), /远征/)
}
badValue(full, 'endings.11', { ...full.endings[11], page: 13, venue: 13 })
const original = JSON.stringify(legacy)
for (const value of [null, undefined, 0, {}, '', ' ', '{}', '[]', 'null', '{', '1e999', 'false', 'badvalue', packed.slice(0, -2)])
  reject(value)
for (const [name, value] of [
  ['v', 3],
  ['page', 1],
  ['music', 1],
  ['quiet', 'false'],
  ['featured', 8],
  ['trained.4', 2],
  ['xp.1', -50],
  ['dawns.1', {}],
  ['pool.rates.SR', 64.9999],
  ['pool.rates.UR', 10],
  ['pool.tickets', -1],
  ['pool.draws', 1.5],
  ['pool.draws', 2],
  ['pool.copies', { 1: 1, 2: 1 }],
  ['pool.owned.0', 8],
  ['pool.owned.1', 1],
  ['pool.owned.2', 9],
  ['pool.history.0.no', 3],
  ['pool.history.0.id', '4'],
  ['pool.history.0.rank', 'SR'],
  ['pool.history.0.pity', 'badvalue'],
  ['pool.noUR', 19],
  ['pool.srStreak', 1],
  ['pool.copies.8', 1],
  ['pool.quick', 'true'],
  ['runs.3.page', 37],
  ['runs.3.page', 3],
  ['runs.3.phase', 'reward'],
  ['runs.3.pos', -1],
  ['runs.3.flags.first', 'badvalue'],
  ['runs.3.support', 9],
  ['runs.3.history.0.0', '<b>badvalue</b>'],
  ['runs.3.history.0.1', 'javaScript:badvalue'],
  ['runs.3.history.0.1', '<img onerror="badvalue">'],
  ['runs.3.history.0.0', '&#60;script&#62;'],
  ['runs.3.history.0.1', '\u202ebadvalue'],
  ['runs.3.history.0.1', 'data:text/html,badvalue'],
  ['runs.3.history.0.1', 'badvalue'.repeat(120)],
  ['runs.3.history.0.1', '\x00'],
  ['runs.3.history', [['绯雪']]],
  ['moves.3', 39],
  ['branches.99-11', true],
  ['letters.3-field-1', 'badvalue'],
  ['outfits.3', 'gala'],
  ['lastNote.3.route', 5],
  ['logbook', [0]],
  ['cinema', [65]],
  ['puzzles', [19]],
  ['puzzles', ['1']],
  ['sound', { music: 1.1, effects: 0 }],
])
  badValue(legacy, name, value)
for (const [name, value] of [
  ['runs.2.venue', 0],
  ['endings.34.last', 33],
  ['endings.11.support', 1],
  ['moves.1', 39],
  ['dawns.2', false],
  ['afterhours.1.album.0.b', 2],
  ['afterhours.2.album.2.play.step', 7],
  ['afterhours.3.latest', 3],
  ['afterhours.1.run.line', -2],
  ['afterhours.2.run.chapter', 6],
  ['afterhours.3.run.look', 'gala'],
  ['afterhours.3.run.note', 'badvalue'],
  ['afterhours.1.run.touch', [2, 4]],
  ['afterhours.3.album.0.v', 2],
  ['campaign.cleared', 31],
  ['campaign.sequence', -2],
])
  badValue(full, name, value)
for (const [name, value] of [
  ['team', [1, 1]],
  ['earned', ['s3x']],
  ['battle.stageId', 3],
  ['battle.deck', 'nova'],
  ['battle.turn', 5],
  ['battle.phase', 'done'],
  ['battle.enemy.hp', 0],
  ['battle.enemy.hand.0', '__proto__'],
  ['battle.player.hand.0', 's2v'],
  ['battle.player.hp', 27],
  ['battle.seed', -1],
  ['battle.intent', 'badvalue'],
  ['battle.log', ['<svg onLoad="badvalue">']],
  ['battle.swapped', 0],
  ['battle.tactics.1', 'base'],
  ['battle.roundWinner', false],
  ['battle.sequence', null],
  ['battle.startCleared', 1],
])
  badValue(active, 'campaign.' + name, value)
badValue(completed, 'campaign.battle.winner', 'enemy')
badValue(completed, 'campaign.battle.reason', 'badvalue')
const changed = JSON.parse(packed)
changed.state.pool.tickets++
reject(JSON.stringify(changed), /校验/)
reject(JSON.stringify({ ...changed, version: 2 }), /版本/)
reject(JSON.stringify({ ...changed, format: 'badvalue' }), /版本/)
reject(' '.repeat(A.maxBytes) + original, /超过/)
reject('"' + '汉'.repeat(349526) + '"', /超过/)
reject('['.repeat(128) + '0' + ']'.repeat(128), /层级/)
reject(JSON.stringify(Array(1025).fill(0)), /过长/)
reject(JSON.stringify(Object.fromEntries(Array.from({ length: 129 }, (_, i) => [i, 1]))), /过多/)
for (const k of [
  '__proto__',
  'constructor',
  'prototype',
  'toString',
  'hasOwnProperty',
  'toJSON',
  '__defineGetter__',
  '\\u005f_proto__',
]) {
  reject(original.replace('"pool":{', '"pool":{"' + k + '":{"badvalue":true},'), /字段名/)
}
reject(original.replace('绯雪', '\\u003cscript\\u003ebadvalue'), /异常文字/)
reject(original.replace('"v":2', '"v":3,"\\u0076":2'), /重复字段/)
reject(original.replace('"featured":3', '"featured":"<script>badvalue","featured":3'), /重复字段/)
assert.equal(Object.prototype.badvalue, undefined)
assert.equal(JSON.stringify(legacy), original)
assert.equal(A.pack(full), packed)
const cycle = { ...legacy }
cycle.cycle = cycle
assert.throws(() => A.pack(cycle), /导出/)
assert.throws(() => A.pack({ ...legacy, pool: { ...legacy.pool, tickets: Infinity } }))
assert.throws(() => A.pack({ ...legacy, campaign: { ...C.initial(), battle: NaN } }), /导出/)
assert.throws(() => A.pack(Object.assign(Object.create({ badvalue: true }), legacy)), /导出/)
assert.deepEqual(A.read(A.pack(Object.assign(Object.create(null), legacy))).state, legacy)
assert.deepEqual(A.read(JSON.stringify(JSON.parse(packed), null, 2)).state, full)
assert.equal(A.maxBytes, 1048576)
console.log('拒绝', blocked, '份畸形、超限、篡改或可疑输入。未改动原进度和对象原型。')
