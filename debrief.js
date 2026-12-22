// 在一次真实交锋后，用出牌前的公开画面比较同一拍。复盘不接收战斗存档。
;(() => {
  'use strict'
  const W = window
  const C = W.Campaign
  const esc = (s) => String(s ?? '').replace(/[<>&"']/g, (c) => '&#' + c.charCodeAt(0) + ';')
  const side = ({ hp, maxHp, shield, charge, last, energy }) => ({ hp, maxHp, shield, charge, last, energy })
  const gap = (out) => out.player.hp - out.enemy.hp
  const beats = (card, intent) => C.strong[card.element].includes(intent.element)
  const board = (id, cleared) => {
    const b = W.Puzzles?.boards?.[id - 1]
    return b && b.id === id && Number.isInteger(cleared) && b.unlock <= cleared ? b : null
  }
  const result = (card, out) => ({
    name: card.name,
    element: card.element,
    hp: out.player.hp,
    shield: out.player.shield,
    enemyHp: out.enemy.hp,
    enemyShield: out.enemy.shield,
  })

  // 必须先收到 Campaign.act 的 clash。换牌、让局和未成功出牌均无样本。
  function find(view, events, cleared) {
    if (view?.phase !== 'play' || !view.intent || !events?.length) return null
    const hit = events.find((e) => e.type === 'clash')
    if (!hit?.preview || hit.enemy?.id !== view.intent.id) return null
    const chosen = view.hand.findIndex((c) => c.id === hit.player?.id)
    const old = hit.preview
    if (chosen < 0 || old.winner === 'player') return null

    // preview 只需要双方公开面板、敌方本拍亮牌和我方原手牌。没有随机种子或牌堆。
    const table = {
      phase: 'play',
      turn: view.turn,
      stageId: view.stageId,
      ...(view.master ? {master:true} : {}),
      player: { ...side(view.player), hand: view.hand.map((c) => c.id) },
      enemy: side(view.enemy),
      intent: view.intent.id,
    }
    let best = 2, note = null
    for (const [i, card] of view.hand.entries()) {
      if (i === chosen) continue
      const alt = C.preview(table, i, !!old.player.spent)
      if (!alt || alt.winner === 'enemy') continue
      // 优先考虑能改变本局裁决的牌，其次比较拍后生命差。留牌价值没有计入。
      const flip = alt.winner === 'player' && old.winner === 'enemy'
      const score = gap(alt) - gap(old) + (flip ? 100 : 0)
      if (score <= best) continue
      const pierce = alt.player.pierce && !old.player.pierce && old.enemy.blocked > 0
      if (!pierce && (!beats(card, view.intent) || beats(hit.player, view.intent))) continue
      // 第一题也示范了克制与映月穿盾，供尚未开启专项题的新档练习。
      const lesson = (pierce ? [11, 5, 1] : [2, 1]).find((id) => board(id, cleared))
      if (!lesson) continue
      best = score
      note = {
        round: view.round,
        turn: view.turn,
        intent: { name: view.intent.name, element: view.intent.element },
        last: view.player.last,
        played: result(hit.player, old),
        other: result(card, alt),
        blocked: old.enemy.blocked,
        reflected: old.enemy.reflected,
        pierce,
        ...(old.player.spent || old.enemy.spent ? {
          star: { ours: old.player.power, enemy: old.enemy.power, alt: alt.player.power, counter: alt.enemy.power }
        } : {}),
        lesson,
      }
    }
    return note
  }

  const mark = (e) =>
    `<span class="db-mark" data-element="${esc(e)}">${W.FrontierArt?.glyph(e, 17) || ''}${esc(e)}</span>`
  function explanation(n) {
    const el = n.other.element
    const chain = C.link(n.last, el)
    if (!n.pierce) {
      const plus = chain ? `上一拍是${n.last}牌，接${el}还能触发「${chain.split(' · ')[0]}」。` : ''
      return `${el}克${n.intent.element}，这张${el}牌能获得 3 点攻击加成。${plus}`
    }
    const effect = n.reflected ? `，还反伤 ${n.reflected} 点` : ''
    const why = el === '月' && chain ? `${n.last}接月触发「映月」，加 2 攻并穿盾`
      : el === '月' && n.star?.alt === 2 ? '满星能强化月牌可加 2 攻并穿盾' : `「${n.other.name}」自带穿盾`
    return `敌盾挡下了 ${n.blocked} 点攻击${effect}。${why}，可以避开这次格挡${n.reflected ? '和反伤' : ''}。`
  }
  function entry(n) {
    if (!n && !W.Puzzles) return ''
    const label = n ? `复盘第 ${n.round} 局第 ${n.turn} 拍 · ${n.pierce ? '穿盾' : '克制'}` : '去星盘残局练一练'
    return `<button type="button" class="db-entry" data-ft="${n ? 'debrief' : 'atlas'}"${n ? ' aria-haspopup="dialog"' : ''}>
      ${W.FrontierArt?.glyph('compass', 20) || ''}${esc(label)}<span aria-hidden="true">›</span></button>`
  }
  function panel(n, cleared, solved = () => false) {
    if (!n) return ''
    const b = board(n.lesson, cleared)
    const drill = b
      ? `<button type="button" class="ft-action ft-gold" data-ft="drill-${b.id}">${solved(b.id) ? '复习' : '试一题'} · ${esc(b.title)}</button>`
      : ''
    const card = (title, c) =>
      `<th scope="col" data-element="${esc(c.element)}"><span>${title}</span>${mark(c.element)}<strong>${esc(c.name)}</strong></th>`
    const line = (label, key) =>
      `<tr><th scope="row">${label}</th><td>${esc(n.played[key])}</td><td>${esc(n.other[key])}</td></tr>`
    const power = value => ['普通','强化受克','强化'][value]
    const star = (who, from, to) => !from ? '' : `<tr><th scope="row">${who}星能</th><td>${power(from)}</td><td>${power(to)}</td></tr>`
    const energy = n.star ? star('我方', n.star.ours, n.star.alt) + star('敌方', n.star.enemy, n.star.counter) : ''
    return `<div class="db-panel">
      <p class="db-beat">第 ${esc(n.round)} 局第 ${esc(n.turn)} 拍<span>敌方亮牌 ${mark(n.intent.element)} ${esc(n.intent.name)}</span></p>
      <table aria-label="两种出牌后的生命和护盾">
        <thead><tr><th scope="col">本拍结束</th>${card('已出', n.played)}${card('若出', n.other)}</tr></thead>
        <tbody>${line('我方生命', 'hp')}${line('敌方生命', 'enemyHp')}${line('我方护盾', 'shield')}${line('敌方护盾', 'enemyShield')}${energy}</tbody>
      </table>
      <p class="db-why">${esc(explanation(n))}</p>
      <p class="db-limit">这里只比较这一拍。哪张牌值得留，还要看你的打算。</p>
      <div class="ft-choices"><button type="button" class="ft-action" data-ft="close">返回结算</button>${drill}</div>
    </div>`
  }
  W.Debrief = { find, entry, panel }
})()
