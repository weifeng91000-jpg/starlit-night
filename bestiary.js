// 星夜远征 · 敌情图鉴。只读敌人公开配方，不接收存档或对局。
;(() => {
  'use strict'
  const { glyph, halo, foe } = window.FrontierArt
  const colors = { 水: '#83e5ff', 火: '#ff9881', 风: '#79edb9', 月: '#d2b5ff', 光: '#ffe6a1' }
  const roman = ['', 'Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ']
  const mark = (e, n = 17) => `<span class="ft-el" style="--el:${colors[e]}">${glyph(e, n)}${e}</span>`
  const button = (action, label, style, attrs = '') =>
    `<button type="button" class="${style}" data-bf="${action}" ${attrs}>${label}</button>`
  const code = (s) => s.chapter + '-' + (((s.id - 1) % 5) + 1)

  function recipe(stage) {
    // 固定配方末两格为主招。普通敌人的同招式还会出现在本族或副系中。
    const main = stage.master ? stage.art+'5' : stage.cards[12].id,
      unique = new Map()
    for (const c of stage.cards) {
      if (!unique.has(c.id)) unique.set(c.id, { card: c, count: 0, main: c.id === main })
      unique.get(c.id).count++
    }
    return [...unique.values()].sort(
      (a, b) => b.main - a.main || b.count - a.count || a.card.id.localeCompare(b.card.id),
    )
  }

  function advice(c) {
    if (c.pierce && c.finish) return '留治疗给第四拍，穿盾伤害直接扣生命。'
    if (c.pierce && c.hunt) return '这招穿盾。尽早回满生命，避开拍初的追击。'
    if (c.pierce) return '穿盾直接扣生命。受伤时可接水连携回血。'
    if (c.riposte) return '避开自带护盾的牌，可用光连携补盾。'
    if (c.reflect) return '用穿盾技或月连携绕开格挡，避开反伤。'
    if (c.finish) return '留厚盾给第四拍，前几拍的余盾也能抵挡。'
    if (c.hunt) return '拍初就判定追击。提前保住满血才能避开。'
    if (c.burst) return '看敌方蓄势。它会与这招的爆发加成叠加。'
    if (c.charge) return '本拍先积盾，防备下一拍的蓄势加攻。'
    if (c.heal) return '治疗先于伤害。趁敌人满血时集中进攻。'
    if (c.shield >= 3) return '护盾能留到局末。用穿盾技或接月连携。'
    return '看本拍亮出的元素，换色连携还能叠加克制。'
  }
  function details(item, strong) {
    const { card: c, main } = item
    const counters = Object.keys(strong)
      .filter((k) => strong[k].includes(c.element))
      .map((k) => mark(k))
      .join(' ')
    return `<div class="bf-skill"><b>${main ? '主招 · ' : ''}${c.name}</b><span>${c.desc}</span></div>
      <div class="bf-counters">用 ${counters} 克制 ${mark(c.element)} <b>攻 +3</b></div>
      <div class="bf-note">${advice(c)}</div>`
  }
  function tile({ card: c, count, main }, i) {
    const stats = ['攻 ' + c.attack, c.shield && '盾 ' + c.shield, c.heal && '疗 ' + c.heal]
      .filter(Boolean)
      .join('  ')
    return button(
      'card-' + i,
      `<i style="color:${colors[c.element]}">${glyph(c.element, 22)}<em>${c.element}</em></i>
      <span><b>${c.name}${main ? '<small>主招</small>' : ''}</b><span>${stats}</span></span><strong>×${count}</strong>`,
      'bf-card',
      `aria-pressed="${main}"`,
    )
  }

  // The actor owns its canvas. Its optional ready callback hides the SVG only
  // for the current mount, even when an old atlas finishes loading later.
  function portrait(host, id, actor) {
    const still = host.querySelector('.bf-ink'),
      target = host.querySelector('.bf-actor')
    let current = true,
      controller,
      motion
    function reset() {
      current = false
      still.hidden = false
      target.hidden = true
      motion?.cancel()
      const previous = controller
      controller = null
      try {
        previous?.dispose()
      } catch {}
    }
    function play(name) {
      if (controller) {
        try {
          controller.play(name)
        } catch {
          reset()
        }
      }
      motion?.cancel()
      if (still.hidden || name === 'idle' || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
        return
      const frames =
        name === 'attack'
          ? [
              { transform: 'translateY(-6%) scale(.88)' },
              { transform: 'translateY(5%) scale(1.14)', filter: 'brightness(1.35)' },
              { transform: 'none' },
            ]
          : [
              { transform: 'translateX(-5%) rotate(-5deg)', filter: 'brightness(1.7)' },
              { transform: 'translateX(4%) rotate(3deg)' },
              { transform: 'none' },
            ]
      motion = still.animate?.(frames, { duration: 420, easing: 'ease-out' })
    }
    if (actor?.mount) {
      try {
        controller = actor.mount(target, id, () => {
          if (current) still.hidden = true
        })
        if (!controller) reset()
        else play('idle')
      } catch {
        reset()
      }
    }
    return { play, dispose: reset }
  }

  function mount(host, { stageId, cleared, encounter = false, master = false, actor, asset, back }) {
    const { stages, chapters, strong } = window.Campaign
    const limit = 1 + Math.max(0, Math.floor(Number(cleared) || 0))
    // Some puzzle boards borrow a later enemy. Only that encounter is added.
    const seen = stages.filter((s) => s.id <= limit || (encounter && s.id === stageId))
      .map(s=>master && s.id===stageId && s.id<=cleared ? window.Campaign.masterStage(s.id)||s : s)
    const first = seen.find((s) => s.id === stageId)
    if (!first) return () => {}
    let stage,
      moves,
      figure,
      disposed = false
    const find = (selector) => host.querySelector(selector)
    const control = (key) => find(`[data-bf="${key}"]`)
    const byChapter = (id) => seen.find((s) => s.chapter === id)
    function tabs(chapter) {
      return chapters
        .map((c) => {
          const open = !!byChapter(c.id)
          const text = open ? c.name : '未抵达'
          return button(
            'chapter-' + c.id,
            `<b>${roman[c.id]}</b><small>${text}</small>`,
            'bf-tab',
            `aria-label="第${c.id}章 ${text}" aria-pressed="${chapter === c.id}"${open ? '' : ' disabled'}`,
          )
        })
        .join('')
    }
    function show(s, focus) {
      if (!s || s === stage || disposed) return
      figure?.dispose()
      stage = s
      moves = recipe(s)
      const chapter = chapters.find((c) => c.id === s.chapter)
      const index = seen.indexOf(s)
      host.style.setProperty('--chapter', chapter.color)
      host.innerHTML = `<nav class="bf-switch" aria-label="敌情章节">
        ${button('return', icon('back', 16) + '敌情', 'bf-return', 'aria-label="返回当前敌情"')}${tabs(s.chapter)}
        </nav>
        <div class="bf-columns">
          <div class="bf-subject">
            <div class="bf-name">
              ${button('prev', icon('next', 19), 'ft-circle bf-prev', 'aria-label="上一位"' + (!index ? ' disabled' : ''))}
              <div aria-live="polite"><small>${s.master?'传奇 · '+s.title:chapter.name+' · '+code(s)}</small>
              <b>${s.boss ? glyph('crown', 18) : ''}${s.name}</b></div>
              ${button('next', icon('next', 19), 'ft-circle', 'aria-label="下一位"' + (index === seen.length - 1 ? ' disabled' : ''))}
            </div>
            <div class="bf-scene ft-relic" aria-hidden="true">${halo}<div class="bf-ink">${foe(s, false, asset)}</div><div class="bf-actor"></div></div>
            <div class="bf-actions" role="group" aria-label="动作演示">
              ${button('idle', icon('eye', 16) + '待机', 'bf-pose')}
              ${button('attack', icon('blade', 16) + '攻击', 'bf-pose')}
              ${button('hurt', icon('shield', 16) + '受击', 'bf-pose')}
            </div>
            <div class="bf-hint">${s.rule ? `<strong>${s.rule}</strong>` : ''}<b>${s.style}</b>${s.tip}</div>
          </div>
          <div class="bf-recipe">
            <div class="bf-total"><b>${icon('cards', 18)} 整副 ${s.cards.length} 张</b><span>点选招式查看应对</span></div>
            <div class="bf-info" aria-live="polite">${details(moves[0], strong)}</div>
            <div class="bf-pack">${moves.map(tile).join('')}</div>
          </div>
        </div>`
      figure = portrait(host, s.id, actor)
      if (focus) {
        const active = control(focus)
        const next = active?.disabled ? control('chapter-' + s.chapter) : active
        next?.focus({ preventScroll: true })
      }
    }
    function action(key) {
      const [cmd, value] = key.split('-')
      if (cmd === 'return') return back()
      if (cmd === 'chapter') return show(byChapter(+value), key)
      if (cmd === 'prev' || cmd === 'next') return show(seen[seen.indexOf(stage) + (cmd === 'prev' ? -1 : 1)], cmd)
      if (cmd === 'card' && moves[+value]) {
        moves.forEach((_, i) => control('card-' + i).setAttribute('aria-pressed', String(+value === i)))
        find('.bf-info').innerHTML = details(moves[+value], strong)
      } else if (['attack', 'hurt', 'idle'].includes(key)) figure.play(key)
    }
    function click(e) {
      const target = e.target.closest('[data-bf]')
      if (target && !target.disabled) action(target.dataset.bf)
    }
    function key(e) {
      if (e.altKey || e.metaKey || e.ctrlKey || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return
      e.preventDefault()
      action(e.key === 'ArrowLeft' ? 'prev' : 'next')
    }
    show(first)
    host.addEventListener('click', click)
    host.addEventListener('keydown', key)
    return () => {
      if (disposed) return
      disposed = true
      host.removeEventListener('click', click)
      host.removeEventListener('keydown', key)
      figure.dispose()
    }
  }
  window.Bestiary = { mount }
})()
