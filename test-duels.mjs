// node test-duels.mjs · 只替换页面容器和动画。牌会、混组、战斗路由、账本和存读都走正式生成包。
import assert from 'node:assert/strict'
globalThis.window = {}
for (const file of ['archive', 'campaign', 'summon', 'runtime']) await import('./' + file + '.js')
const { StarRuntime: runtime, Campaign: C, Archive: A, Pool } = window
delete globalThis.window
const R = C.rival, L = C.league
const copy = structuredClone
const stats = { clicks: 0, saves: 0, plays: 0, reports: 0, results: 0 }
const name = id => C.heroes[id].name
const deck = p => p.deck + (p.mix ? '/' + p.mix.join(',') : '')
const list = cards => '<section data-list="' + cards.map(c => c.id).join(',') + '"></section>'
const button = (cmd, text, cls = '', attrs = '') =>
  `<button type="button" class="${cls}" data-ft="${cmd}" ${attrs}>${text}</button>`
const cmdPattern = /<button\b[^>]*?data-ft="([^"]+)"[^>]*>/g
function profile(cleared = 30) {
  return A.read(JSON.stringify({
    v: 2, campaign: { ...C.initial(), cleared }, trained: { 7: 1 },
    pool: { ...Pool.initial(), tickets: 0, owned: [1, 2, 3, 4, 7] },
  })).state
}
// Like frontier.js, resolve data-ft once, ignore disabled entries, and handle
// the dialog close button outside the mirror room. No DOM parser needed.
function mount(st) {
  let page = '', modal = '', replay = false, report, saveText, outcome, fault
  const shell = () => modal || page
  const buttons = () => [...shell().matchAll(cmdPattern)].map(([tag, action]) => ({ tag, action }))
  const find = action => buttons().find(b => b.action === action)
  function shown(action) {
    const entry = find(action)
    assert.ok(entry, '未显示 ' + action + '，当前入口 ' + buttons().map(b => b.action).join(' '))
    return entry.tag
  }
  const disabled = action => /\bdisabled\b/.test(shown(action))
  const selected = action => assert.match(shown(action), /aria-pressed="true"/, action)
  function save() {
    saveText = A.pack(st)
    assert.deepEqual(A.read(saveText).state, st)
    stats.saves++
  }
  const room = runtime.duels({
    state: st, game: C, book: L, button, name, list, deck, save,asset:n=>'assets/'+n,
    colors: Object.fromEntries(Object.keys(C.strong).map(k => [k, '#abcdef'])),
    img: id => 'art-' + id, focus: () => '', portrait: id => '<i data-hero="' + id + '"></i>',
    icon: k => '[' + k + ']', mark: k => '[' + k + ']', element: (el, title) => el + title,
    engraving: c => c.name, emblem: id => String(id), stats: c => c.attack + '/' + c.shield,
    pledge: n => '<span data-tickets="' + n + '"></span>', matchups: () => '[matchups]', stars: () => '[stars]',
    sound() {}, error: text => assert.fail(text),
    map() { director.detach(); page = '[map]'; modal = '' },
    pop(title, body) { modal = button('close', '') + title + body },
    open(body, hasReplay, choosing) {
      director.detach()
      modal = ''
      replay = hasReplay
      page = body + (choosing?button('duelhall','')+button('auctionhistory',''):button('duelmap', '')) + button('duelrules', '') + (hasReplay ? button('duellog', '') : '')
    },
    play(b) {
      modal = ''
      assert.equal(room.battle(), b)
      assert.ok(['round', 'play'].includes(C.view(b).phase))
      page = '[play]'
      outcome = null
      director.attach()
      stats.plays++
    },
    report(b) { report = b; modal = button('close', ''); stats.reports++ },
  })
  const director = runtime.director({
    read: () => room.battle() && C.view(room.battle()),
    dispatch: room.issue,
    commit() { room.record(); save() },
    error(e) { fault = e },
    animate(_, timing) { timing.end() },
    strike() {},
    resume({ to }) {
      if (to.phase === 'done') {
        outcome = room.result()
        page = outcome.body + outcome.controls
        stats.results++
      }
    },
  })
  function click(action, seed) {
    assert.equal(disabled(action), false, action)
    stats.clicks++
    if (action === 'close') { modal = ''; return }
    const [cmd, arg] = action.split('-')
    assert.equal(typeof room.commands[cmd], 'function', action)
    const rng = Math.random
    try {
      if (seed !== undefined) Math.random = () => seed / 2 ** 32
      room.commands[cmd](arg)
    } finally { Math.random = rng }
  }
  function issue(action) {
    const n = stats.saves
    director.issue(action)
    if (fault) throw fault
    assert.equal(stats.saves, n + 1)
    assert.equal(director.busy(), false)
  }
  function checkHand(draft) {
    click('duelhand')
    const cards = draft.team.flatMap(h => C.heroCards(h, draft)).concat(C.deckCards(draft.deck, draft))
    assert.equal(cards.length, 14)
    assert.ok(shell().includes(list(cards)))
    click('close')
  }
  return { st, room, click, find, disabled, selected, issue, checkHand, shell, buttons,
    enter: room.hall, leave: () => director.dispose(), saved: () => A.read(saveText).state,
    report: () => report, replay: () => replay, result: () => outcome, status: () => director.status() }
}

// The same public preview policy drives standalone seed selection and the real
// controller. No fallback to the player suggestion button on the champion tier.
function response(b) {
  const v = C.view(b)
  if (v.phase === 'round') return { type: 'next' }
  const boost = v.player.energy === C.energy.max
  const scores = v.hand.map((_, index) => {
    const { player: p, enemy: e, winner } = C.preview(b, index, boost)
    return p.hp - e.hp + (p.shield - e.shield) / 2 + (winner === 'player' ? 80 : winner === 'enemy' ? -80 : 0)
  })
  return { type: 'play', index: scores.indexOf(Math.max(...scores)), boost }
}
function winningSeed(st, id, tier, draft) {
  for (let seed = 1; seed <= 80; seed++) {
    if (st.duels?.last?.seed === seed) continue
    const trial = R.open({ ...st, campaign: draft }, id, tier, seed)
    while (trial.battle.phase !== 'done') assert.ok(R.act(trial, response(trial.battle)).length)
    if (trial.battle.winner === 'player') return seed
  }
  assert.fail('未找到可通关局面 ' + tier + id)
}
function finish(ui, give = false) {
  const b = ui.room.battle()
  while (b.phase !== 'done') {
    ui.issue(give && b.phase === 'play' ? { type: 'pass' } : response(b))
  }
  assert.equal(ui.status(), 'finished')
  const result = ui.result()
  assert.ok(result.heading && result.body && result.controls && ui.find('duelhall'))
  assert.equal(ui.st.duels.active, undefined)
  assert.deepEqual(ui.saved(), ui.st)
  const snapshot = copy(ui.st)
  ui.room.record()
  assert.deepEqual(ui.room.result(), result)
  assert.deepEqual(ui.st, snapshot)
  return result
}
function win(ui, id, tier, draft, rematch = false) {
  const st = ui.st, old = copy(st)
  if (rematch) assert.equal(ui.status(), 'finished')
  else {
    ui.selected('duelpick-' + id)
    ui.selected('dueltier-' + tier)
  }
  const seed = winningSeed(st, id, tier, draft)
  ui.click('duelgo', seed)
  assert.equal(ui.status(), 'choose')
  const ticket = st.duels.active
  assert.deepEqual([ticket.captain, ticket.tier, ticket.team, ticket.deck, ticket.mix], [id, tier, draft.team, draft.deck, draft.mix])
  assert.equal(ticket.seed, seed)
  assert.equal(ui.room.battle().bonus, 0)
  const result = finish(ui)
  const first = !old.duels?.[tier].includes(id)
  const reward = first ? tier === 'spar' ? 1 : 2 : 0
  const xp = first ? tier === 'spar' ? 20 : 40 : 12
  assert.ok(st.duels[tier].includes(id))
  assert.equal(result.first, first)
  assert.equal(st.pool.tickets, old.pool.tickets + reward)
  assert.equal(!!ui.find('summon'), !!st.pool.tickets)
  if (reward) assert.ok(result.body.includes('data-tickets="' + reward + '"'))
  else assert.ok(!result.body.includes('data-tickets='))
  assert.ok(result.body.includes('+' + xp))
  for (const h of draft.team) {
    assert.equal(st.xp[h], (old.xp[h] || 0) + xp)
    assert.equal(st.bonds[h] || 0, (old.bonds[h] || 0) + Number(first))
    assert.ok(result.body.includes(name(h)))
  }
  assert.deepEqual(st.campaign, old.campaign)
  assert.equal(st.duels.wins, (old.duels?.wins || 0) + 1)
  return result
}

// 首次跨过入口关卡以及从地图返回时，读取的是刚调整完的远征配置。
{
  const st = profile(4), ui = mount(st)
  ui.enter()
  assert.equal(ui.shell(), '')
  st.campaign.cleared = 5
  st.campaign.team = [3, 2]
  assert.ok(C.equipDeck(st.campaign, 'tide'))
  ui.enter()
  assert.equal(ui.replay(), false)
  assert.equal(ui.buttons().filter(b => b.action.startsWith('duelpick-')).length, 8)
  ui.checkHand(st.campaign)
  ui.click('duelrules')
  for (const s of ['[matchups]', '[stars]', R.rule]) assert.ok(ui.shell().includes(s))
  ui.click('close')
  ui.click('dueltier-crown')
  assert.ok(ui.disabled('duelgo'))
  ui.room.commands.duelgo()
  assert.equal(ui.room.battle(), undefined)
  ui.click('dueltier-spar')
  ui.click('duelchange')
  assert.ok(!ui.find('duelbuild') && !ui.find('duelkit-wing'))
  assert.ok(ui.disabled('duelskill-vow'))
  ui.click('duelskill-echo')
  ui.click('duelkit-cinder')
  ui.click('dueldress')
  ui.checkHand({ ...st.campaign, deck: 'cinder', tactics: { 3: 'echo' } })
  ui.click('duelmap')
  assert.equal(ui.shell(), '[map]')
  st.campaign.team = [1, 2]
  ui.enter()
  ui.checkHand(st.campaign)
  assert.equal(st.duels, undefined)
  ui.click('duelpick-2')
  win(ui, 2, 'spar', st.campaign)
  assert.ok(!ui.find('dueltier-crown'))
  ui.click('duelpick-1')
  ui.click('dueltier-crown')
  ui.click('duelpick-2')
  assert.ok(ui.disabled('duelgo'))
  ui.leave()
}

// 编辑中的改动、已确认的牌会阵容和远征队伍分别独立。援护不进入牌会的 14 张牌。
{
  const st = profile(10)
  assert.ok(C.equipReserve(st, 7))
  const original = copy(st), ui = mount(st)
  const normal = { ...C.initial(), cleared: 10 }
  ui.enter()
  ui.checkHand(normal)
  ui.click('duelchange')
  ui.selected('duelslot-0')
  assert.ok(ui.disabled('dueljoin-2'))
  assert.ok(!ui.find('dueljoin-8'))
  ui.click('dueljoin-3')
  ui.click('duelskill-echo')
  ui.click('duelslot-1')
  assert.ok(ui.disabled('dueljoin-3'))
  ui.click('dueljoin-4')
  ui.click('duelkit-wing')
  ui.click('close')
  ui.checkHand(normal)
  ui.click('duelchange')
  ui.selected('dueljoin-1')
  ui.selected('duelkit-dawn')
  ui.click('dueljoin-3')
  ui.click('duelskill-echo')
  ui.click('duelslot-1')
  ui.click('dueljoin-4')
  ui.click('duelkit-wing')
  ui.click('duelbuild')
  assert.ok(!ui.find('duelmix-sglass'))
  ui.click('duelmix-stide')
  ui.click('duelmix-flip')
  ui.click('duelbackmix')
  ui.selected('duelkit-wing')
  ui.click('duelbuild')
  ui.click('duelmix-stide')
  ui.click('duelmix-k1')
  ui.click('duelmix-o2')
  ui.selected('duelmix-k1')
  ui.selected('duelmix-o0')
  assert.match(ui.shell(), /<footer>[\s\S]*?duelwearmix[\s\S]*?<\/footer>/)
  ui.click('duelwearmix')
  const draft = { ...normal, team: [3, 4], tactics: { 3: 'echo' },
    deck: 'wing', mix: C.weave.make('wing', 1, 'tide', 2, 10) }
  ui.selected('duelbuild')
  assert.ok(ui.shell().includes(list(C.deckCards('wing', draft))))
  assert.match(ui.shell(), /<footer>[\s\S]*?dueldress[\s\S]*?<\/footer>/)
  ui.click('dueldress')
  ui.checkHand(draft)
  ui.click('duelchange')
  ui.click('duelreset')
  ui.selected('dueljoin-1')
  ui.selected('duelkit-dawn')
  ui.click('close')
  ui.click('duelpick-8')
  ui.checkHand(draft)
  ui.click('duelfoe')
  assert.ok(ui.shell().includes(list(R.list('spar')[7].cards)))
  ui.click('close')
  assert.deepEqual(st, original)
  const n = stats.plays
  ui.click('duelgo', 47)
  ui.room.commands.duelgo()
  assert.equal(stats.plays, n + 1)
  assert.equal(ui.room.battle().reserve, undefined)
  assert.deepEqual(st.duels.active.tactics, draft.tactics)
  assert.deepEqual(st.duels.active.mix, draft.mix)
  const b = ui.room.battle()
  const roster = draft.team.flatMap(h => C.heroCards(h, draft)).concat(C.deckCards(draft.deck, draft))
  assert.deepEqual(b.player.hand.concat(b.player.pile).sort(), roster.map(c => c.id).sort())
  ui.issue({ type: 'swap', index: 1 })
  ui.issue(response(ui.room.battle()))
  const frozen = copy(ui.room.battle())
  ui.room.pause()
  ui.click('close')
  assert.deepEqual(ui.room.battle(), frozen)
  ui.room.pause()
  ui.click('duelhall')
  assert.equal(ui.room.battle(), undefined)
  assert.deepEqual(ui.room.issue({ type: 'play', index: 0 }), [])
  ui.checkHand(draft)
  assert.ok(!ui.find('duelchange'))
  assert.ok(ui.disabled('dueltier-crown') && ui.disabled('duelpick-2'))
  ui.room.commands.duelpick('2')
  ui.room.commands.dueltier('crown')
  ui.selected('duelpick-8')
  ui.selected('dueltier-spar')
  ui.click('duelgive')
  ui.click('close')
  ui.click('duelgo')
  assert.deepEqual(ui.room.battle(), frozen)
  ui.issue({ type: 'pass' })
  assert.equal(ui.status(), 'interval')
  const interval = copy(ui.room.battle())
  const resumed = mount(ui.saved())
  ui.leave()
  resumed.enter()
  resumed.selected('duelpick-8')
  resumed.checkHand(draft)
  resumed.click('duelgo')
  assert.deepEqual(resumed.room.battle(), interval)
  assert.equal(resumed.status(), 'interval')
  resumed.issue({ type: 'next' })
  resumed.room.pause()
  resumed.click('duelgive')
  resumed.click('duelabort')
  assert.deepEqual(resumed.saved(), original)
  assert.equal(resumed.room.battle(), undefined)
  assert.ok(!resumed.replay())
  resumed.click('duelchange')
  resumed.click('duelreset')
  resumed.click('dueldress')
  resumed.checkHand(normal)
  resumed.leave()
}

// 两种桌次与所有底栏去向。故意隔位先胜 1、3，冠军 1 的下一位必须跳过未解锁的 2。
{
  const st = profile()
  st.campaign.team = [3, 4]
  assert.ok(C.equipDeck(st.campaign, 'glass'))
  const ui = mount(st), p = st.campaign
  ui.enter()
  ui.click('dueltier-crown')
  assert.ok(ui.disabled('duelgo'))
  ui.click('dueltier-spar')
  win(ui, 1, 'spar', p)
  ui.click('duelhall')
  ui.click('duelpick-3')
  win(ui, 3, 'spar', p)
  ui.click('dueltier-crown')
  ui.click('duelpick-1')
  ui.click('duelfoe')
  assert.ok(ui.shell().includes(list(R.list('crown')[0].cards)))
  ui.click('close')
  win(ui, 1, 'crown', p)
  assert.ok(!ui.find('duelpick-2'))
  ui.click('duelpick-3')
  win(ui, 3, 'crown', p)
  for (const id of [2, 4, 5, 6, 7, 8]) {
    ui.click('duelspar-' + id)
    win(ui, id, 'spar', p)
    ui.click('dueltier-crown')
    const won = win(ui, id, 'crown', p)
    if (!st.pool.owned.includes(id)) assert.ok(won.body.includes(name(id)) && won.body.includes('召唤'))
  }
  assert.equal(st.pool.tickets, 24)
  assert.ok(ui.find('duelgo') && !ui.find('dueltier-crown'))
  const film = copy(ui.room.battle())
  const collected = copy(st)
  ui.click('duelgo', 51)
  assert.equal(ui.status(), 'choose')
  assert.deepEqual(st.duels.last, collected.duels.last)
  assert.equal(st.duels.active.tier, 'crown')
  assert.equal(st.duels.active.captain, 8)
  ui.room.pause()
  ui.click('duelgive')
  ui.click('duelabort')
  assert.deepEqual(ui.saved(), collected)
  assert.ok(ui.replay())
  const before = copy(st)
  ui.click('duellog')
  assert.deepEqual(ui.report(), film)
  assert.deepEqual(st, before)
  ui.click('close')
  // 新牌局临时离场后，上一场仍可回看，不能覆盖正在进行的输入记录。
  ui.click('duelgo', 51)
  ui.issue(response(ui.room.battle()))
  const pending = copy(ui.room.battle())
  ui.room.pause()
  ui.click('duelhall')
  ui.click('duellog')
  assert.deepEqual(ui.report(), film)
  ui.click('close')
  ui.click('duelgo')
  assert.deepEqual(ui.room.battle(), pending)
  const lost = finish(ui, true)
  assert.equal(lost.first, false)
  assert.ok(!ui.find('summon') && ui.find('duelgo'))
  for (const field of ['campaign', 'pool', 'xp', 'bonds']) assert.deepEqual(st[field], before[field])
  while (st.pool.tickets) Pool.draw(st.pool, 1, () => .5)
  win(ui, 8, 'crown', p, true)
  assert.equal(st.pool.tickets, 0)
  ui.click('duelhall')
  ui.click('dueltier-spar')
  win(ui, 8, 'spar', p)
  assert.equal(st.duels.wins, 18)
  assert.equal(st.duels.played, 19)
  ui.leave()
}
// Pick two cards, leave for the map, reopen on another mount, then play the
// actual public recipes. Same-pool rematch keeps the offer, not the hand order.
{
  let st=profile(5), ui=mount(st)
  ui.enter()
  ui.click('dueltier-draft')
  assert.ok(ui.disabled('duelgo'))
  ui.click('dueltier-spar')
  win(ui,1,'spar',st.campaign)
  ui.click('dueltier-draft')
  ui.click('duelchange')
  assert.ok(!ui.find('duelskill-echo')&&!ui.find('duelkit-dawn'))
  ui.click('dueljoin-3')
  ui.click('dueldress')
  ui.click('duelgo',132)
  const first=L.current(st)
  for (let round=1;round<=4;round++){
    const q=L.current(st), key='auctiontake-'+round
    assert.equal(q.round,round)
    assert.ok(ui.disabled(key))
    if(q.taken!==-1)assert.ok(ui.disabled('auctionpin-'+q.taken))
    const i=q.offer.findIndex((_,i)=>i!==q.taken)
    ui.click('auctionpin-'+i)
    ui.selected('auctionpin-'+i)
    assert.equal(ui.disabled(key),false)
    ui.click(key)
    const updated=L.current(st)
    assert.equal(updated.history.at(-1).own.id,q.offer[i].id)
    assert.deepEqual(ui.saved(),st)
    ui.click('auctionhistory')
    for(const item of updated.history)for(const key of ['own','foe','out'])
      assert.ok(ui.shell().includes(item[key].name))
    ui.click('close')
    if(round===2){
      ui.click('duelhall')
      assert.ok(ui.disabled('dueltier-crown') && ui.disabled('duelpick-6'))
      ui.click('duelmap')
      st=ui.saved()
      ui.leave()
      ui=mount(st)
      ui.enter()
      ui.selected('dueltier-draft')
      ui.click('duelgo')
      assert.deepEqual(L.current(st),updated)
    }
  }
  const q=L.current(st)
  for(const [button,cards] of [['duelhand',q.player],['duelfoe',q.enemy]]){
    ui.click(button)
    assert.ok(ui.shell().includes(list(cards)))
    ui.click('close')
  }
  ui.click('auctionstart')
  assert.deepEqual(ui.room.battle().selection,q.selection)
  ui.issue(response(ui.room.battle()))
  ui.room.pause()
  ui.click('duelhall')
  ui.click('duelfoe')
  assert.ok(ui.shell().includes(list(q.enemy)))
  ui.click('close')
  ui.click('duelgo')
  ui.room.details()
  ui.click('auctionhistory')
  assert.ok(ui.shell().includes(q.history[3].out.name))
  ui.click('close')
  finish(ui)
  const prior=copy(st.duels.last)
  ui.click('auctionagain',44)
  assert.equal(st.duels.picking.pool,prior.pool)
  assert.notEqual(st.duels.picking.seed,prior.seed)
  assert.deepEqual(L.current(st),first)
  {
    const cur=L.current(st)
    const openSlot=[0,1,2].find(i=>i!==cur.taken)
    let prevented=0
    ui.room.key({key:String(openSlot+1),preventDefault(){prevented++}})
    assert.equal(prevented,1)
    ui.selected('auctionpin-'+openSlot)
    ui.room.key({key:'ArrowRight',preventDefault(){prevented++}})
    assert.equal(prevented,2)
    ui.room.key({key:'Enter',preventDefault(){prevented++}})
    assert.equal(prevented,3)
    assert.equal(L.current(st).round,2)
  }
  ui.click('duelhall')
  ui.click('duelgive')
  ui.click('duelabort')
  assert.ok(!st.duels.picking&&!st.duels.active)
  assert.deepEqual(st.duels.last,prior)
  ui.click('duellog')
  assert.deepEqual(ui.report().selection,q.selection)
  ui.leave()
}
console.log('星港牌会交互通过 · 换阵、争牌、续局、回看、换池与同池重选、奖励与底栏动作', stats)
