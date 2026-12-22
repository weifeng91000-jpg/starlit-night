// 星夜远征 · The engine owns all rules. This view only commits engine actions.
;(() => {
  'use strict'
  const { glyph, halo, spell } = window.FrontierArt
  const tones = { 水: '#83e5ff', 火: '#ff9881', 风: '#79edb9', 月: '#d2b5ff', 光: '#ffe6a1' }
  const roman = ['', 'Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ']
  const idLabel = (id) => Math.ceil(id / 5) + '-' + (((id - 1) % 5) + 1)
  const escape = (t) => String(t ?? '').replace(/[<>&"']/g, (c) => '&#' + c.charCodeAt(0) + ';')
  const btn = (a, t, c = '', attrs = '') =>
    `<button type="button" class="${c}" data-ft="${a}" ${attrs}>${t}</button>`
  const round = (a, i, title) => btn(a, icon(i, 21), 'ft-circle', `aria-label="${title}" title="${title}"`)
  const el = (e, text = '', n = 18) => `<span class="ft-el" style="--el:${tones[e]}">${glyph(e, n)}${text}</span>`
  const seal = `<span class="ft-divider">${glyph('compass', 20)}</span>`
  const basic = (c) =>
    [c.attack && '攻 ' + c.attack, c.shield && '盾 ' + c.shield, c.heal && '疗 ' + c.heal]
      .filter(Boolean)
      .join('  ')
  const on = (yes) => `aria-pressed="${!!yes}"`
  const perks = (a) => a.map((t) => `<em>${escape(t)}</em>`).join('')
  const pledge = (n) => `<span class="ft-gift">${icon('mail', 18)}契约信 × ${n}</span>`
  function mount(root, ctx) {
    const C = window.Campaign
    const face = window.StarRuntime.cardface
    const { legends, trophies, chronicle, islands, council } = window.StarRuntime
    const { st, by, level, img, save, sfx, toast } = ctx
    const toReview = () => ctx.review ? btn('showcase',
      '<img src="'+ctx.asset('art-compass.webp')+'" alt=""><span>试演</span>', 'ft-manual rv-jump',
      'aria-label="返回星港试演" title="返回星港试演"') : ''
    function foe(opponent, small = false) {
      if(!opponent.tier)return window.FrontierArt.foe(opponent,small,ctx.asset)
      const lead=view?.stageId===opponent.id&&view.intent?.hero||opponent.captain
      const ally=opponent.team.find(id=>id!==lead)
      return `<span class="ft-foe ml-faces${small?' ft-mini':''}">${[lead,ally].map(id=>
        `<span style="--mc:${tint(id)}"><img src="${img(id)}" alt="" style="${face.focus(id)}"></span>`).join('')}</span>`
    }
    const stamp = (stage) => `<span class="ft-relic">${halo}${foe(stage)}</span>`
    const owned = st.pool.owned
    const p = (st.campaign = C.normalize(st.campaign, owned, st))
    const reduced = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const frontier = () => Math.min(C.stages.length, p.cleared + 1)
    const stageBy = (id) => C.stages[id - 1]
    const chapterBy = (id) => C.chapters[id - 1]
    const deckBy = (id) => C.decks.find((d) => d.id === id)
    const deckTitle = (s) => s.selection?'争牌':deckBy(s.deck).name + (s.mix ? '×' + deckBy(s.mix[1].slice(0,-1)).name : '')
    const cardOrigin = (card) => card.pair?'双人合奏':view.selection?'争牌':deckBy(card.id.slice(0,-1))?.name || deckBy(view.deck).name
    const tableName = (tier) => tier==='spar'?'切磋':tier==='draft'?'争牌':'冠军'
    const versus = (e) => Object.keys(C.strong).filter((a) => C.strong[a].includes(e))
    const tabs = C.chapters.map((c) => C.stages.filter((s) => s.chapter === c.id))
    const tint = (id) => ctx.tones[id]
    let live = true,
      page,
      stage,
      chapter = 0,
      view,
      result,
      drag
    let candidate = owned.includes(+ctx.candidate) && C.heroes[+ctx.candidate] ? +ctx.candidate : 0
    let slot = 0,
      chosen,
      selected = -1,
      recommended = -1,
      boost = false,
      advice = '',
      fast = false
    let techHero, techKey, returnHero
    root.innerHTML =
      '<section class="ft"><div class="ft-back"></div><div class="ft-view"></div><dialog class="ft-modal"></dialog></section>'
    const q = (s) => root.querySelector('.ft-' + s)
    const area = q('view'),
      dialog = q('modal')
    let modalReturn = null, modalKey = ''
    function pop(title, body, key = '') {
      // Redrawing a skill, hero or deck choice should keep the active
      // control in place, even if the panel was scrolled on a small phone.
      const same = dialog.open && dialog.getAttribute('aria-label') === title
      const anchor = same && document.activeElement?.dataset?.ft
      const scroll = same ? dialog.scrollTop : 0
      dialog.setAttribute('aria-label', title)
      dialog.className = 'ft-modal ft-' + (key || 'note')
      dialog.innerHTML = `<div class="ft-inner">
        <header><h2>${glyph('compass', 24)}${title}</h2>${round('close', 'close', '关闭')}</header>
        ${body}</div>`
      if (!dialog.open) {
        modalReturn = document.activeElement
        modalKey = modalReturn?.dataset?.ft || ''
        area.inert = true
        const topBar = document.querySelector('#bar')
        if (topBar) topBar.inert = true
        dialog.showModal()
      } else {
        const control = anchor && dialog.querySelector('[data-ft="' + anchor + '"]')
        ;(control || dialog.querySelector('button'))?.focus?.({ preventScroll: true })
      }
      dialog.scrollTop = scroll
    }
    function releaseModal() {
      area.inert = false
      const topBar = document.querySelector('#bar')
      if (topBar) topBar.inert = false
      const backEl = modalReturn?.isConnected ? modalReturn : (modalReturn?.isConnected === false && modalKey ? root.querySelector('[data-ft="' + modalKey + '"]') : null)
      modalReturn = null
      modalKey = ''
      if (root.isConnected && backEl) backEl.focus?.({ preventScroll: true })
    }
    dialog.onclose = releaseModal
    function close() {
      releaseModal()
      if (dialog.open) dialog.close()
    }
    function backdrop(s) {
      stage = s
      if (chapter === s.chapter) return
      chapter = s.chapter
      const c = chapterBy(chapter)
      root.style.setProperty('--chapter', c.color)
      const name = ['', 'night', 'sea', 'festival', 'tower', 'day', 'ball'][chapter]
      q('back').innerHTML =
        name === 'night'
          ? `<svg width="100%" height="100%" viewBox="0 628 1254 626" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><image href="${ctx.asset('moonrise.png')}" width="1254" height="1254"/></svg>`
          : name === 'day'
            ? `<img alt="" src="${ctx.asset('harbor.png')}">`
            : window.scenery(name)
    }
    const audioLabel = () => (st.music ? '关闭声音' : '开启声音')
    const audioBtn = () => round('audio', st.music ? 'sound' : 'mute', audioLabel())
    // The atlas borrows a separate Campaign battle. A regular match can stay
    // paused throughout a puzzle, including across chapter and roster changes.
    const P = window.Puzzles
    const D = window.Debrief
    let debrief = null
    let puzzle = null,
      atlasChapter = 1,
      origin = null
    const active = () => (puzzle ? puzzle.battle : mirror.battle() || watch.battle() || p.battle)
    const rewind=window.StarRuntime.rewind({btn,icon,round,el})
    let branch=null,decisionPoint=null,published=null
    const project=(i,energy)=>branch?branch.preview(i,energy):C.preview(active(),i,energy)
    function clearReplay(){
      branch=decisionPoint=published=null
      C.backplay.clear()
    }
    function leaveTable(){
      // An unfinished campaign can briefly visit the puzzle atlas. Its
      // recorded decisions still belong to the live table when we return.
      if(!p.battle){
        clearReplay()
        finalFrames=[]
        debrief=null
      }
      director.detach()
      arena.suspend()
      close()
    }
    function replayAction(arg){
      if(!live||p.battle||puzzle||stage.tier||view?.light||(!branch&&page!=='result'))return
      const tape=C.backplay.list()
      if(!tape.length)return
      if(arg==='menu'){
        const key=published?.hinge||(!branch?focusBeat():null)
        return pop('同局再试',rewind.menu(tape,published?.view||view,decisionPoint?.id,key),'rewind')
      }
      if(arg==='back'){
        if(!branch||!published)return
        close()
        const {view:original,scroll}=published
        view=original
        branch.release()
        branch=decisionPoint=published=null
        verdict(false)
        area.scrollTop=scroll
        area.querySelector('[data-ft="rp-menu"]')?.focus?.({preventScroll:true})
        return
      }
      if(arg==='undo'){
        if(!branch?.undo())return
      }else{
        const at=tape.find(p=>p.id===Number(arg))
        if(!at||!dialog.open)return
        const next=C.backplay.open(at.id)
        if(!next)return
        published??={view,scroll:area.scrollTop,hinge:focusBeat()}
        decisionPoint=at
        branch=next
      }
      close()
      ctx.clearToast?.()
      sfx('page')
      view=branch.view()
      if(view.phase==='play')battle()
      else verdict(false)
    }
    const solved = (id) => !!st.puzzles?.includes(id)
    const number = (n) => String(n).padStart(2, '0')
    const starIcon = `<svg class="pz-sign" width="23" height="23" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
      <circle cx="16" cy="16" r="12"/><path d="M16 1L20 12 31 16 20 20 16 31 12 20 1 16 12 12Z M7 7L25 25M25 7L7 25"/><circle cx="16" cy="16" r="3" fill="currentColor"/></svg>`
    function entry() {
      if (!P) return ''
      const ready = P.boards.some((b) => b.unlock <= p.cleared && !solved(b.id))
      return btn(
        'atlas',
        starIcon + '<span><i>星盘</i>残局</span>',
        'pz-entry' + (ready ? ' pz-ready' : ''),
        'aria-label="星盘残局" title="星盘残局"',
      )
    }
    function puzzleHeader() {
      const b = puzzle?.board
      const head = b
        ? round('atlas', 'back', '返回选题') + `<h2><small>残局 ${number(b.id)}</small> ${b.title}</h2>`
        : round('leaveatlas', 'back', p.battle ? '继续远征战斗' : '返回远征地图') +
          `<h2>星盘残局</h2><span class="ft-count">${P.boards.filter((b) => solved(b.id)).length} / ${P.boards.length}</span>`
      const tools = b
        ? btn(
            'undo',
            icon('rewind', 19) + '<span>撤回</span>',
            'pz-undo',
            'aria-label="撤回上一步" title="撤回上一步（Z）"' + (!puzzle.path ? ' disabled' : ''),
          ) +
          btn('speed', fast ? '×2' : '×1', 'ft-circle ft-speed', 'title="切换战斗速度（X）" aria-label="切换战斗速度"')
        : btn(
            'leaveatlas',
            icon(p.battle ? 'play' : 'map', 17) + (p.battle ? ' 继续远征' : ' 远征地图'),
            'pz-home',
          )
      return `<header class="ft-head pz-head"><div>${head}</div><div>${tools}
        ${btn('pmanual', icon('book', 19) + '<span>玩法</span>', 'ft-manual', 'aria-label="残局玩法"')}<span class="ft-sound">${audioBtn()}</span>
        </div></header>`
    }
    function puzzleTile(b) {
      const s = stageBy(b.stage),
        done = solved(b.id),
        locked = b.unlock > p.cleared
      const rating = ((b.id - 1) % 3) + 1
      const rank = icon('star', 13).repeat(rating)
      const action = locked
        ? icon('lock', 16) + ' 通关 ' + idLabel(b.unlock) + ' 解锁'
        : done
          ? icon('check', 18) + ' 已解 · 复玩'
          : '挑战残局 ' + icon('next', 15)
      const pair = b.team.map((id) => by(id).name).join(' · ') + '　' + deckBy(b.deck).name
      return btn(
        'puzzle-' + b.id,
        `<span class="pz-serial"><i>${number(b.id)}</i><span aria-label="难度 ${rating} 星">${rank}</span></span>
         <span class="pz-sigil">${stamp(s)}</span>
         <span class="pz-case"><strong>${b.title}</strong><small>${b.story}</small></span>
         <span class="pz-pair">${b.team.map(mini).join('')}<span>${pair}</span></span>
         <span class="pz-go">${action}</span>`,
        'pz-tile' + (locked ? ' pz-lock' : done ? ' pz-clear' : ''),
        locked ? 'disabled' : '',
      )
    }
    function atlas(which) {
      leaveTable()
      if (!origin) origin = { stage, page, selected, advice, fast, boost }
      const first = P.boards.find((b) => !solved(b.id) && b.unlock <= p.cleared)
      const ch = +which || puzzle?.board.chapter || first?.chapter || chapter
      atlasChapter = ch
      puzzle = null
      page = 'atlas'
      area.scrollTop = 0
      const boards = P.boards.filter((b) => b.chapter === ch)
      backdrop(stageBy(boards[0].stage))
      ctx.scene?.({ battle: false, chapter })
      area.className = 'ft-view ft-atlas'
      area.innerHTML = `${puzzleHeader()}<div class="pz-atlas">
        <div class="pz-title">
          <h1>${starIcon}<small>第 ${roman[ch]} 章</small>${P.themes[ch - 1]}</h1>
          <span>固定牌序 · 借用搭档</span><b>首次解出　${pledge(1)}</b>
        </div>
        <div class="pz-cases">${boards.map(puzzleTile).join('')}</div>
        <nav class="ft-chapters" aria-label="切换残局章节">${P.themes
          .map((title, i) => {
            const available = p.cleared >= i * 5
            const complete = P.boards.filter((b) => b.chapter === i + 1).every((b) => solved(b.id))
            return btn(
              'atlas-' + (i + 1),
              `<b>${roman[i + 1]}${complete ? icon('check', 14) : ''}</b><small>${title}</small>`,
              'ft-chapter' + (available ? '' : ' ft-sealed'),
              on(ch === i + 1) + ' aria-label="第' + (i + 1) + '章 ' + title + '"',
            )
          })
          .join('')}</nav>
      </div>`
    }
    function leaveAtlas() {
      close()
      const previous = origin
      origin = null
      puzzle = null
      fast = previous.fast
      if (!p.battle) return map(previous.stage.id)
      view = C.view(p.battle)
      backdrop(view.stage)
      ctx.scene?.({ battle: true, boss: !!stage.boss, chapter })
      if (view.phase === 'round') return verdict(false)
      battle(previous.selected, previous.boost)
      if (previous.advice) selectCard(previous.selected, previous.advice)
    }
    function challenge(id) {
      const next = P.open(+id, p.cleared)
      if (!next) return
      close()
      puzzle = next
      view = C.view(active())
      backdrop(view.stage)
      ctx.scene?.({ battle: true, boss: !!stage.boss, chapter })
      sfx('magic')
      battle()
    }
    function undo(critical = false) {
      const k = critical ? P.guide(puzzle)?.pivot : undefined
      if (!P.rewind(puzzle, k)) return
      close()
      view = C.view(active())
      if (view.phase === 'round') verdict(false)
      else battle()
    }
    function puzzleBook() {
      const b = puzzle?.board
      pop(
        '星盘残局',
        `${b ? '<h3>' + number(b.id) + ' · ' + b.title + '</h3><p>' + b.story + '</p>' + seal : ''}
        <h3>接手一场未完的战斗</h3>
        <p>照常先赢两局。每题借用固定搭档和牌组，牌序不变，可以无限撤回。战斗中点左边的搭档，能预看接下来要抽的牌。</p>
        <p>星数越多，推演越难。点「提示」先看思路，再按需揭示下一步。走入死局时，可以退回关键一步。</p>
        <p>首次解出　${pledge(1)}。可随时复玩。离开本题会重置残局，原有远征阵容、进度和战斗都会保留。</p>
        <div class="ft-choices">${btn('rules', '战斗规则', 'ft-action')}
        ${b ? btn('log', '战报', 'ft-action') + btn('puzzle-' + b.id, '重新挑战', 'ft-action ft-gold') : btn('close', '开始选题', 'ft-action ft-gold')}</div>`,
      )
    }
    const turnLabel = (g) => '第 ' + g.round + ' 局 · 第 ' + g.turn + ' 拍'
    function wrongTurn(g) {
      return `<div class="pz-error"><b>${turnLabel(g)}　${escape(g.mistake.name)}</b><p>从这一步起，余下的走法都无法取胜。此前的选择可以保留。</p></div>`
    }
    function puzzleHint() {
      const g = P.guide(puzzle)
      const b = puzzle.board
      pop(
        '解题提示',
        `<h3>${number(b.id)} · ${b.title}</h3><p>${b.clue}</p>
       ${g.mistake ? wrongTurn(g) : '<p class="pz-soft">目前仍有胜路。想再推演一下，或是直接看下一步？</p>'}
        <div class="ft-choices">${btn('close', '再想想', 'ft-action')}
        ${g.mistake ? btn('correct', '退回这一步', 'ft-action ft-gold') : btn('reveal', '揭示一步', 'ft-action ft-gold')}</div>`,
      )
    }
    function reveal() {
      const g = P.guide(puzzle)
      close()
      if (g.mistake) return undo(true)
      const a = g.action
      if (a.type === 'pass') {
        selected = -1
        advice = '点「让局」，把剩下的手牌带到下一局。'
        preview()
      } else selectCard(a.index, a.type === 'swap' ? g.name : '')
      markAction(a)
    }
    function moveList(moves) {
      return `<div class="pz-route">${moves.map((m) => (m.type === 'next' ? '<span>下一局</span>' : '<b>' + escape(m.name) + '</b>')).join(icon('next', 13))}</div>`
    }
    // A pass and an unfinished clash can both leave the HP bars level.
    // Only describe a shield comparison when the engine actually used one.
    const tiedScore = legends.tiebreak
    function puzzleReview() {
      const last = puzzle.moves.slice().reverse().find((m) => m.clash)
      const a = last.clash.preview.player
      const tags = [...a.tags]
      if (a.heal) tags.push('治疗 +' + a.heal)
      if (a.blocked) tags.push('格挡 ' + a.blocked)
      const { player, enemy } = view
      const score = tiedScore(view) || `生命 ${player.hp} 比 ${enemy.hp}　${escape(view.reason)}`
      return `${moveList(puzzle.moves)}
        <p class="pz-notes"><b>第 ${last.turn} 拍 · ${last.name}</b>　造成 ${a.damage} 点伤害
        ${tags.length ? '<small>' + escape(tags.join(' · ')) + '</small>' : ''}</p>
        <p>${score}</p>`
    }
    function puzzleEnd(sound) {
      const b = puzzle.board,
        won = view.winner === 'player'
      const next = P.boards[b.id]
      const canAdvance = next && next.unlock <= p.cleared
      const reward = result.first ? '首次解出　' + pledge(1) : '本题首解奖励已领取'
      const body = won
        ? `<div class="pz-prize">${reward}</div>${puzzleReview()}`
        : (tiedScore(view) ? '<p>' + tiedScore(view) + '</p>' : '') +
          wrongTurn(P.guide(puzzle)) + '<p class="pz-notes">' + b.clue + '</p>'
      const choices =
        btn('atlas', '返回选题', 'ft-action') +
        btn('puzzle-' + b.id, '重试本题', 'ft-action' + (won && !canAdvance ? ' ft-gold' : '')) +
        (won
          ? canAdvance
            ? btn('puzzle-' + next.id, '下一题 ' + icon('next', 15), 'ft-action ft-gold')
            : ''
          : btn('correct', '退回这一步', 'ft-action ft-gold'))
      page = 'result'
      area.scrollTop = 0
      area.className = 'ft-view ft-verdict pz-end' + (won ? ' ft-victory' : '')
      area.innerHTML = `<div class="ft-result">
       <div class="ft-laurel">${won ? halo + starIcon : foe(stage, true)}</div>
       <small>星盘残局　${number(b.id)} · ${b.title}</small><h1>${won ? '星盘已解' : '再推一步'}</h1>
       ${body}
       <div class="ft-choices">${choices}</div>
       <div class="pz-review">${btn('log', icon('rewind', 16) + ' 战报', 'ft-review') + btn('example', icon('book', 16) + ' 参考解法', 'ft-review')}</div>
       </div>`
      if (sound) sfx(won ? 'win' : 'hit')
    }
    function showSolution() {
      const b = puzzle.board
      pop(
        '参考解法',
        `<h3>${number(b.id)} · ${b.title}</h3>${moveList(P.example(b))}<p>${b.lesson}</p>
       <div class="ft-choices">${btn('close', '返回', 'ft-action') + btn('puzzle-' + b.id, '重新挑战', 'ft-action ft-gold')}</div>`,
      )
    }
    function header(fight = false) {
      if (puzzle) return puzzleHeader()
      if(branch&&fight)return rewind.head(decisionPoint,branch.canUndo(),fast)
      const proof=fight?compass.title():''
      const head = fight
        ? `${round('pause', 'pause', '暂停战斗')}<h2>${proof||`<small>${stage.tier?tableName(stage.tier):view.light?'巡夜':view.master?'传奇':idLabel(stage.id)}</small> ${stage.name}`}</h2>`
        : `${toReview()||round('home', 'back', '返回大厅')}<h2>星夜远征</h2><span class="ft-count">${p.cleared} / ${C.stages.length}</span>`
      const tools = fight
        ? btn(
            'speed',
            fast ? '×2' : '×1',
            'ft-circle ft-speed',
            'title="切换战斗速度（X）" aria-label="切换战斗速度"',
          ) + round('log', 'rewind', '战报')
        : btn(
            'summon',
            icon('mail', 20) + st.pool.tickets + icon('plus', 14),
            'ft-wallet',
            'title="契约召唤" aria-label="契约信 ' + st.pool.tickets + '，前往召唤"',
          )
      return `<header class="ft-head"><div>${head}</div><div>${tools}${fight ? '' : entry()}
        ${btn('rules', icon('book', 19) + '<span>规则</span>', 'ft-manual', 'aria-label="战斗规则"')}<span class="ft-sound">${audioBtn()}</span>
      </div></header>`
    }
    function route() {
      const nodes = tabs[chapter - 1]
      const coords = islands[chapter - 1]
      const path = coords
        .slice(1)
        .map(([x, y], i) => {
          const [a, b] = coords[i]
          const bend = (a+x)*.5
          return `<path class="${nodes[i].id <= p.cleared ? 'ft-lit' : ''}" d="M${a} ${b}C${bend} ${b} ${bend} ${y} ${x} ${y}" vector-effect="non-scaling-stroke"/>`
        })
        .join('')
      return `<div class="ft-chart" aria-label="章节路线">
        <div class="ft-isle">
        <img src="${escape(ctx.asset('isle'+chapter+'.webp'))}" alt="" width="960" height="570" draggable="false">
        <svg viewBox="0 0 100 100" class="ft-course" preserveAspectRatio="none" aria-hidden="true">${path}</svg>
        ${nodes
          .map((s, i) => {
            const done = s.id <= p.cleared,
              locked = s.id > frontier(),
              here = s.id === stage.id
            const state = done ? '已通过' : locked ? '未解锁' : '可挑战'
            const g = s.boss
              ? glyph('crown', 31)
              : done
                ? icon('check', 24)
                : locked
                  ? icon('lock', 20)
                  : icon('blade', 25)
            return btn(
              'node-' + s.id,
              `<span class="ft-waypoint">${g}${compass.lit(s.id)?'<span class="ms-star">★</span>':''}</span>
            <span class="ft-callout"><i>${idLabel(s.id)}</i><b>${s.name}</b></span>`,
              'ft-node' + (s.boss ? ' ft-chief' : '') + (done ? ' ft-won' : locked ? ' ft-fog' : ' ft-current'),
              `${on(here)} aria-label="${idLabel(s.id)} ${s.name} ${state}" title="${coords[i][2]} · ${s.name}" style="left:${coords[i][0]}%;top:${coords[i][1]}%"`,
            )
          })
          .join('')}
        </div></div>`
    }
    const mini = (id) => `<span class="ft-portrait" style="--h:${tint(id)};${face.focus(id)}"><img alt="" src="${img(id)}"></span>`
    const kits = window.StarRuntime.playbook(st,C.formation,{
      btn, icon, asset:ctx.asset, label:id=>by(id).name, badge:mini, deck:deckTitle,
      shield:team=>C.bonus(team,level), element:el, strong:C.strong,
      now:()=>p.team.flatMap(id=>C.heroCards(id,p)).concat(C.deckCards(p.deck,p)),
      target:()=>({title:idLabel(stage.id)+' '+stage.name,cards:stage.cards}),
      body:pop, jump:(key,top)=>{
        if(top)dialog.scrollTop=0
        dialog.querySelector('[data-ft="kit-'+key+'"]')?.focus?.({preventScroll:true})
      },
      inspect:cards=>cardList(cards),
      awake:()=>live&&page==='map'&&!p.battle,
      commit:()=>{save();sfx('magic');map(stage.id)},
      exit:close,warn:toast,
    })
    function specialEntry() {
      const team = p.team.map((i) => C.tactics(st, i)).filter(Boolean)
      const selected = team.filter((t) => t.selected !== 'base')
      const ready = team.find((t) => t.options.some((o) => o.id !== 'base' && o.unlocked && !o.earned))
      const text = selected.length
        ? selected.map((t) => t.options.find((o) => o.id === t.selected).card.name).join(' · ')
        : !team.length
          ? '三位主角可用'
          : ready
            ? '有新招可选'
            : team.some((t) => t.options[1].unlocked)
              ? '选择技能'
              : '收录私笺或通关 1-5'
      return btn(
        'special-' + (ready?.base.hero || team[0]?.base.hero || 1),
        icon('date', 17) + ' 专属战术' + `<span>${text}</span>` + icon('next', 15),
        'ft-special',
      )
    }
    function squad() {
      const deck = deckBy(p.deck)
      const choices = relicState()
      const token = wearing(choices)
      const found = choices.options.some((o) => o.id && o.unlocked)
      const aid = p.reserve && by(p.reserve)
      const duo=p.duet && C.duets.card(p.duet)
      const kit = p.mix ? deckTitle(p) : duo?deck.name+' · '+duo.name:aid ? deck.name + ' · ' + aid.name : token.id ? deck.name + ' · ' + token.skill : deck.name
      const kitIcon = duo?engraving(duo):token.id ? emblem(token.id) : icon('cards', 25)
      const kitLabel = '切换战术牌组与主线信物，当前' + deckTitle(p) + '，' + (duo?duo.name:aid ? aid.name + '援护' : token.name) + (p.cleared >= 5 ? '，可选伙伴援护' : '') + (p.cleared>=C.weave.unlock?'，开放自组战术':'')+(duo?'，已装备合奏牌':'')
      const fresh = C.decks.find((d) => d.unlock === p.cleared && d.id !== p.deck)
      return `<div class="ft-loadout">
        ${btn('roster', p.team.map((id) => mini(id)).join('') + `<span>上阵伙伴<b>${by(p.team[0]).name} · ${by(p.team[1]).name}</b></span>` + icon('next', 16), 'ft-lineup', 'aria-label="调整上阵伙伴"')}
        ${btn('decks', kitIcon + `<span>${duo?'牌组 · 合奏':p.cleared >= 5 ? '牌组 · 援护' : found ? '牌组 · 信物' : '战术牌组'}<b>${kit}</b></span>` + icon('next', 16) + (fresh ? '<em>新</em>' : ''), 'ft-kit', `style="--kit:${deck.color};--ink:${tones[token.card.element]}" aria-label="${kitLabel}" title="${kitLabel}"`)}
        <div class="kb-open-row">${specialEntry()}${btn('kits',icon('book',16)+' 阵容册','kb-entry','aria-label="打开阵容册"')}</div>
      </div>`
    }
    function bounty(s) {
      const first = s.id > p.cleared
      if (!first && !s.boss) return icon('check', 17) + ' 首通奖励已领取'
      return (
        (first ? '首通' : '复战') +
        ' ' +
        pledge(first ? s.tickets : 1) +
        (s.id === 3 && first ? (owned.includes(3) ? ' ＋ 1 封' : ' ＋ 绯雪') : '')
      )
    }
    // Every suggested pair is available from the opening roster and 1-3.
    // Reading a recommendation never changes either loadout or starts a fight.
    const lineups = {
      5: [1, 2, 'dawn', '璃歌的水牌能克制火和光，紫弦的月牌克火又能穿盾。晨星补上两人缺少的元素。'],
      10: [1, 3, 'tide', '风、月都克制水。绯雪的枪和紫弦的月连携都能穿过蚌母的盾，潮镜还能补足治疗。'],
      15: [2, 3, 'wing', '璃歌能提前治疗，让下一拍开始时的生命高于 13，避开隼王的加攻。绯雪穿盾打伤敌人，逐猎擅长追击。'],
      20: [1, 3, 'glass', '镜灵只能反伤被盾挡住的伤害。紫弦和绯雪都有穿盾技，折光的「折羽」也能绕过格挡。'],
      25: [2, 3, 'oath', '两人的回忆牌在此很合适。「许愿潮音」能为圣誓的「斩誓」蓄势，「山茶破阵」专攻带盾的敌牌。'],
      30: [2, 3, 'nova', '古龙的月牌怕风和光。绯雪的风枪能压制龙牙，星陨补上光牌，璃歌能治疗穿盾造成的伤。'],
    }
    function spar(arg) {
      if(page!=='map'||p.battle||stage.id>frontier())return
      const lesson=C.sparring(stage.id)
      if(!lesson)return
      const which=arg==='0'||arg==='1'?Number(arg):-1
      const label=c=>c.hero?by(c.hero).name:deckBy(c.id.slice(0,-1)).name+'战术'
      const body=window.StarRuntime.sparringView(lesson,which,{btn,icon,sigil:engraving,label,el,tone:tones,asset:ctx.asset})
      pop('两拍拆招 · '+idLabel(stage.id),body,'sparring')
      if(which!==-1)sfx(lesson.routes[which].win?'magic':'page')
      dialog.scrollTop=0
      dialog.querySelector('[data-ft="spar-'+Math.max(0,which)+'"]')?.focus?.({preventScroll:true})
    }
    function lineupGuide() {
      const plan = lineups[stage.id]
      if (page !== 'map' || !plan || stage.id > frontier()) return
      const [a, b, kit, note] = plan
      const ally = (id) => {
        const hero = C.heroes[id]
        const status = p.team.includes(id) ? '已上阵' : owned.includes(id) ? '可上阵' : '未结契'
        return `<div>${mini(id)}<span><b>${hero.name}</b><small>${el(hero.element, hero.element, 14)} · ${status}</small></span></div>`
      }
      const deck = deckBy(kit)
      const bell = stage.id === 25 && p.relic === 38
      pop(
        '配队提示 · ' + stage.name,
        `<div class="ft-pairing">${ally(a)}${ally(b)}
           <div style="--kit:${deck.color}">${icon('cards', 26)}<span><b>${deck.name}</b><small>${p.deck === kit ? '使用中' : '可选牌组'}</small></span></div>
         </div>
         <p>${note}</p>
         ${stage.id===25 && owned.includes(4)?'<p>也可让璃歌和焰姬一同出战。水、火都克光，「赤龙天陨」留到第四拍还能再加 5 攻。</p>':''}
         ${bell ? '<p class="ft-pair-note">圣骑没有穿盾招式，红线铃铛无法触发。圣誓原牌「长夜将尽」更适合持久战。</p>' : ''}
         ${btn('spar',icon('rewind',19)+' 两拍拆招 · 先试一次 '+icon('next',16),'cc-suggest')}
         ${btn('counsel',icon('cards',19)+' 用我的伙伴推演 '+icon('next',16),'cc-suggest')}
         <footer><span>仅供参考，阵容和牌组保持不变。</span>${btn('close', '返回地图', 'ft-action')}</footer>`,
      )
    }
    // Recommendations only change the loadout after confirmation. The
    // report still belongs to the original party if the player stays here.
    const coachArt={name:id=>by(id).name,portrait:mini,deck:deckTitle,icon,element:el,button:btn}
    let consultation=null
    function counsel() {
      if(p.battle||puzzle||!['map','result'].includes(page))return
      const plan=council.consider(C,p,owned,stage,level,page==='result'?finalFrames:[])
      if(!plan)return
      consultation={stage,plan,lock:0,pin:-1,applied:false,expanded:false}
      coachPreview()
    }
    function coachPreview(pin) {
      const t=consultation
      if(!t||t.applied||t.stage!==stage)return
      if(pin==='0'||pin==='1')t.lock^=1<<Number(pin)
      t.choice=t.plan.select(t.lock,t.pin)
      pop('配队推演 · '+stage.name,council.preview(t.choice,t.lock,coachArt,t.expanded),'council')
    }
    function changeKit(revert=false) {
      const t=consultation
      if(!t||t.stage!==stage||t.applied!==revert||!dialog.open)return
      const {before,after,unchanged}=t.choice
      if(unchanged || !t.plan.apply(revert?after.set:before.set,revert?before.set:after.set))return
      t.applied=!revert
      save()
      sfx('magic')
      if(page==='map')map(stage.id)
      if(revert)coachPreview()
      else pop('阵容已调整',council.receipt(t.choice,coachArt),'council')
    }
    let featuredMaster = 0
    function legend(id) {
      if (p.battle || !['map','result'].includes(page) || p.cleared<5) return
      const n = id ? +id : stage.boss && stage.id<=p.cleared ? stage.id : 5*Math.floor(p.cleared/5)
      const current = C.masterStage(n)
      if (!current || p.cleared<n) return
      featuredMaster = n
      const template=legends.book({
        current,journey:p,stages:C.masters,label:idLabel,asset:ctx.asset,icon,mark:glyph,button:btn,portrait:s=>foe(s,true),
        squad:p.team.map(h=>by(h).name).join(' · ')+'　'+deckTitle(p),rule:stageBy(n).rule,
      })
      pop('传奇首领',template,'legends')
    }
    function mscout(id) {
      const current = C.masterStage(+id)
      if(p.battle || !current || +id>p.cleared || featuredMaster!==+id)return
      const counts=new Map()
      for (const c of current.cards) counts.set(c,(counts.get(c)||0)+1)
      const list=[...counts.keys()]
      pop('传奇 · '+current.name, `<h3>${current.title} · ${current.cards.length} 张</h3><p>${current.rule}</p>
        ${cardList(list,id=>'× '+counts.get(list.find(c=>c.id===id)))}
        <footer><span>出牌顺序每战重洗</span>${btn('legend-'+current.id,icon('back',16)+' 传奇首领','ft-action ft-gold')}</footer>`,'wide')
    }
    function masterEntry(s) {
      return btn('legend-'+s.id,glyph('crown',18)+(p.trophies?.includes(s.id)?' 传奇复战':' 传奇挑战'),'ft-action lt-open')
    }
    function target() {
      const s = stage,
        locked = s.id > frontier()
      const guide = !locked && lineups[s.id]
        ? btn('lineupguide', icon('team', 16) + '配队<span>提示</span>', 'ft-pick', 'aria-label="配队提示"')
        : !locked ? btn('spar',icon('cards',16)+'<span>两拍</span>拆招','ft-pick','aria-label="两拍拆招"')
        : ''
      return `<aside class="ft-target">
        ${btn('brief', stamp(s), 'ft-orbit', 'aria-label="查看' + s.name + '的敌情"')}
        <div class="ft-target-copy">
          <div class="ft-label">${s.boss ? glyph('crown') + ' 章末首领' : '第 ' + idLabel(s.id) + ' 关'} <i></i> ${s.style}<span class="ft-anchor">· ${islands[chapter-1][(s.id-1)%5][2]}</span></div>
          <h2>${s.name}${round('brief', 'info', '查看敌情')}${guide}</h2>
          <div class="ft-traits"><span class="ft-palette" title="可能出现的敌牌元素">敌牌 ${s.elements.map((e) => el(e, e)).join(' ')}</span><i></i>${bounty(s)}</div>
          <p>${!locked && s.id===C.energy.unlock ? btn('energy','✦ 星能初现','ft-energy-intro') : ''}${s.tip}</p>
          ${locked?'':compass.entry(s)}
        </div>
        ${squad()}
        ${
          locked
            ? btn('return', icon('lock', 19) + ' 先完成 ' + idLabel(s.id - 1) + ' · 返回当前关', 'ft-action')
            : s.boss && s.id<=p.cleared
            ? `<div class="lt-actions">${btn('start','普通复战','ft-action')}${masterEntry(s)}</div>`
            : btn(
                'start',
                icon('blade', 23) + (s.id <= p.cleared ? '再次挑战' : '进入战斗') + icon('more', 20),
                'ft-action ft-gold',
              )
        }
      </aside>`
    }
    function map(id = frontier()) {
      pastWatch=null
      leaveTable()
      page = 'map'
      area.scrollTop = 0
      backdrop(stageBy(id))
      ctx.scene?.({ battle: false, chapter })
      const c = chapterBy(chapter)
      area.className = 'ft-view ft-map'
      area.innerHTML = `${header()}<div class="ft-journey">
        <section class="ft-region">
          <div class="ft-place">
            <div class="ft-where">${glyph('compass', 22)}第 ${roman[chapter]} 章 <i></i> ${Math.max(0, Math.min(5, p.cleared - 5 * (chapter - 1)))} / 5
            ${p.cleared>=5?btn('legends',glyph('crown',18)+' 传奇 '+(p.trophies?.length||0)+'/6','lt-access','aria-label="传奇首领，已攻克 '+(p.trophies?.length||0)+' 位"'):''}
            ${p.cleared>=C.relay.unlock?btn('watchhall','<img alt="" src="'+ctx.asset('light-moon.webp')+'">'+(st.patrol?.active?'续巡':'巡夜'),
               'lt-access sw-access','aria-label="三更巡夜'+(st.patrol?.active?'，上夜未完':'')+'"'):''}
            ${p.cleared>=C.league.unlock?btn('duelhall',icon('cards',17)+(st.duels?.picking?' 续选':st.duels?.active?' 续局':st.harbor?.active?' 守港':' 牌会'),
               'lt-access ml-access','aria-label="星港牌会'+(st.duels?.picking?'，争牌未完':st.duels?.active?'，牌局未完':'')+'"'):''}</div>
            <h1>${c.name}</h1>
            <p>${c.story}</p>
          </div>
          ${route()}
          <nav class="ft-chapters" aria-label="切换章节">
            ${C.chapters
              .map((a) =>
                btn(
                  'chapter-' + a.id,
                  `<b>${roman[a.id]}</b><small>${a.name}</small>`,
                  'ft-chapter' + (5 * (a.id - 1) > p.cleared ? ' ft-sealed' : ''),
                  on(chapter === a.id) + ' aria-label="第' + a.id + '章 ' + a.name + '"',
                ),
              )
              .join('')}
          </nav>
        </section>
        ${target()}
      </div>`
      if (candidate) {
        const hero = candidate
        candidate = 0
        slot = p.team.includes(hero) ? p.team.indexOf(hero) : 1
        lineup(hero)
      } else if (emblems[pendingRelic]) {
        returnDeck = null
        const id = pendingRelic
        pendingRelic = 0
        relicDetails(id)
      } else if (pendingAid) {
        aidFrom = 'map'
        aidDetails(pendingAid)
        pendingAid = 0
      }
    }
    let disposeBook = null
    function releaseBook() {
      if (!disposeBook) return
      dialog.removeEventListener('close', closedBook)
      disposeBook()
      disposeBook = null
    }
    function closedBook() {
      if (!dialog.open) releaseBook()
    }
    function bestiary() {
      const encounter = !!puzzle && page === 'play'
      if (!window.Bestiary || (!encounter && stage.id > frontier())) return
      const scroll = dialog.scrollTop
      releaseBook()
      pop('敌情图鉴', '<div class="bf-host"></div>', 'fieldbook')
      disposeBook = window.Bestiary.mount(dialog.querySelector('.bf-host'), {
        stageId: stage.id,
        master: !!stage.master,
        cleared: p.cleared,
        encounter,
        actor: ctx.actor,
        asset: ctx.asset,
        back() {
          brief()
          dialog.scrollTop = scroll
          dialog.querySelector('[data-ft="bestiary"]')?.focus?.({ preventScroll: true })
        },
      })
      dialog.addEventListener('close', closedBook)
    }
    function brief() {
      if(mirror.battle())return mirror.details()
      releaseBook()
      if(watch.inBattle())return watch.current()
      const s = stage
      const locked = s.id > frontier() && !(puzzle && page === 'play')
      const entry = window.Bestiary
        ? btn('bestiary', locked ? icon('lock', 15) + '尚未抵达' : icon('book', 17) + '敌情图鉴', 'bf-open', locked ? 'disabled' : '')
        : ''
      const moves = [...new Map(s.cards.map((c) => [c.id, c])).values()]
      pop(
        '敌情 · ' + idLabel(s.id),
        `<div class="ft-bestiary">
        ${stamp(s)}
        <div><h3 class="bf-head"><span>${s.name} ${el(s.element, s.element)}</span>${entry}</h3><p>${s.story}</p>
        <p><b>${s.style}</b>　${s.rule || s.tip}</p>
        <p>可能亮出的敌牌　${s.elements.map((e) => el(e, e)).join(' ')}</p>
        <p>${branch?'同局练习 · 不计战绩与奖励':puzzle ? (solved(puzzle.board.id) ? '本题首解奖励已领取' : '首次解出　' + pledge(1)) : bounty(s)}</p></div></div>
        <h3>看本拍意图选牌</h3>
        <p>每拍都会亮出一张敌牌，用克制它的元素出牌，攻击 +3。</p>
        <div class="ft-weaknesses">${s.elements
          .map(
            (e) =>
              `<span>${el(e, e)}牌用 ${versus(e)
                .map((a) => el(a, a))
                .join(' ')} 克制</span>`,
          )
          .join('')}</div>
        <h3>敌方招式</h3>${cardList(moves)}
        ${!puzzle && s.ending && p.cleared >= s.id ? '<p class="ft-ending">' + s.ending + '</p>' : ''}`,
        'wide',
      )
    }
    function engraving(c) {
      const name = face.art(c)
      if (!name) return glyph(c.element, 52)
      const source = ctx.asset(name)
      return `<span class="ft-engraving">${source ? `<img alt="" draggable="false" src="${escape(source)}">` : ''}${glyph(c.element,52)}</span>`
    }
    function cardList(cards, location) {
      const badge = (c) => c.kind === '信物' || face.art(c)
        ? `<span class="ft-el" style="--el:${tones[c.element]}">${c.kind==='信物'?emblem(c.venue):engraving(c)}${c.element}</span>`
        : el(c.element, c.element)
      return `<div class="ft-list${location ? ' ft-inventory' : ''}">${cards
        .map(
          (c) => `<div class="${c.kind === '结契' || c.kind === '信物' ? 'ft-attuned' : ''}">${badge(c)}<b>${c.name}</b>
        <span>${basic(c)}</span><small>${c.desc}</small>${location ? location(c.id) : ''}</div>`,
        )
        .join('')}</div>`
    }
    const selection = (s) =>
      btn(
        'team-' + s,
        mini(p.team[s]) + `<span>${by(p.team[s]).name}<small>Lv.${level(p.team[s])}</small></span>`,
        'ft-slot',
        on(slot === s),
      )
    function lineup(who = p.team[slot]) {
      chosen = who
      const h = C.heroes[who],
        have = owned.includes(who),
        active = p.team.includes(who)
      const bonus = C.bonus(p.team, level)
      const nextBonus =
        have && !active
          ? C.bonus(
              p.team.map((v, i) => (slot === i ? who : v)),
              level,
            )
          : bonus
      const prompt = p.reserve === who ? '换上' + h.name + '会撤下她的援护牌' :
        p.duet && have && !active ? '换人会撤下「'+C.duets.card(p.duet).name+'」，恢复原牌' :
        have && !active ? '换上' + h.name + ' · 点席位选替换对象' : '选中席位，再点伙伴换人'
      const partner = p.team[active ? 1-p.team.indexOf(who) : 1-slot]
      const same = C.heroes[partner].element === h.element
      const go = !have
        ? btn('summon', '前往召唤', 'ft-action ft-gold')
        : active
          ? btn('close', '完成编队', 'ft-action ft-gold')
          : btn('recruit', '替换' + by(p.team[slot]).name, 'ft-action ft-gold')
      pop(
        '上阵伙伴',
        `<div class="ft-slots">${selection(0)}${selection(1)}
          <p>${prompt}<small>${nextBonus !== bonus ? '开场护盾 ' + bonus + ' → ' + nextBonus : bonus ? '每局开场护盾 +' + bonus : '两人每累计升 2 级，护盾 +1'}</small></p></div>
        <div class="ft-roster">${ctx.cast
          .map((u) => {
            const has = owned.includes(u.id)
            return btn(
              'hero-' + u.id,
              `<img alt="" src="${img(u.id)}">
            <span>${u.name}</span>${!has ? icon('lock', 18) : p.team.includes(u.id) ? icon('check', 18) : ''}`,
              'ft-unit' + (has ? '' : ' ft-unmet'),
              `style="--h:${tint(u.id)};${face.focus(u.id)}" ${on(who === u.id)} aria-label="${u.name}${has ? '' : '，未结契'}"`,
            )
          })
          .join('')}</div>
        <div class="ft-roster-title"><h3>${el(h.element, h.element)} ${h.name} · ${h.weapon}</h3>
          ${C.tactics(st, who) ? btn('adjust-' + who, '专属战术 ' + icon('next', 15), 'ft-adjust') :
            btn('lend-' + who, '援护牌 ' + icon('next',15),'ft-adjust')}</div>
        <p>${h.desc}${same ? '。搭档同属' + h.element + '系，穿插异色战术牌才能触发连携。' : ''}</p>
        ${cardList(C.heroCards(who, p))}
        <footer><span>${have ? (active ? '已上阵' : '结契 Lv.' + level(who)) : who === 3 ? '首通 1-3 即可结契' : '在契约召唤中结识'}</span>${go}</footer>`,
        'wide',
      )
    }
    function special(id, key) {
      const t = C.tactics(st, id)
      if (!t) return
      techHero = id
      techKey = key || t.selected
      const o = t.options.find((v) => v.id === techKey)
      const has = owned.includes(id),
        equipped = techKey === t.selected
      const canEquip = has && o.unlocked && !equipped
      const note = !has
        ? '先与' + by(id).name + '结契后才能装备。'
        : !o.unlocked
          ? o.requirement + '。'
          : o.id === 'base'
            ? '收录私笺或通关 1-5 可选回忆牌，好感达到 12 或通关 3-5 可选誓约牌。'
            : o.earned
              ? '此牌的首次胜利好感已领取。'
              : '打出这张牌并赢下整场，首次额外好感 +2。'
      const roster = [1, 2, 3]
        .map((i) =>
          btn(
            'techhero-' + i,
            mini(i) +
              `<span>${by(i).name}<small>${owned.includes(i) ? '好感 ' + (st.bonds?.[i] || 0) : '未结契'}</small></span>`,
            'ft-slot',
            on(id === i),
          ),
        )
        .join('')
      const sigils = { base: 'single', echo: 'book', vow: 'date',arc:'star',bay:'moon' }
      const homeward=C.homeward.list(st,id)
      const offer=homeward.find(v=>v.open&&!v.read)||homeward.find(v=>!v.open)||homeward[0]
      const choices = t.options
        .map((v) => {
          const c = v.card
          return btn(
            'choice-' + v.id,
            `<span class="ft-tech-seal">${halo}${v.id==='arc'||v.id==='bay'?'<img alt="" src="'+ctx.asset(face.art(c))+'" width="85%">':icon(sigils[v.id], 30)}</span>
          <small>${v.name}</small><b>${c.name}</b><span>${basic(c)}</span>
          <em>${has && v.id === t.selected ? icon('check', 15) + ' 当前' : has && v.unlocked ? '可装备' : icon('lock', 15) + ' 未解锁'}</em>`,
            'ft-option ft-' + v.id,
            on(v.id === techKey),
          )
        })
        .join('')
      const footer = canEquip
        ? btn('weartech', o.id === 'base' ? '恢复原技' : '装备此牌', 'ft-action ft-gold')
        : has && o.id==='echo' && !o.unlocked && ctx.privateNote
          ? btn('unlockecho','去私密邀约','ft-action ft-gold')
        : btn('backtech', !has ? '尚未结契' : equipped ? '正在使用' : '尚未解锁', 'ft-action ft-gold', 'disabled')
      pop(
        '专属战术',
        `<div class="ft-tech-roster">${roster}</div>
        <p class="ft-tech-lead">为${by(id).name}选择第 ${t.slot + 1} 张技能牌，不改变牌库张数。</p>
        <div class="ft-tech-options" data-count="${t.options.length}">${choices}</div>
        ${ctx.homeward?btn('homeward-'+offer.code,icon('heart',15)+' 归航邀约　'+
          (offer.open&&!offer.read?'待赴 · '+offer.title:'专属牌 '+homeward.filter(v=>v.read).length+' / 2')+icon('next',15),'hw-enter'):''}
        <h3>${el(o.card.element, o.card.element)} ${o.card.name} <small>${o.card.desc}</small></h3>
        <p>${note}</p>
        <footer>${btn('backtech', icon('back', 17) + (returnHero ? ' 返回编队' : ' 返回地图'), 'ft-tech-back')}${footer}</footer>`,
        'wide',
      )
    }
    function backTech() {
      if (returnHero) lineup(returnHero)
      else close()
    }
    function wearTech() {
      if (!C.equip(st, techHero, techKey)) return
      save()
      map(stage.id)
      if (returnHero) lineup(returnHero)
      sfx('magic')
      toast(by(techHero).name + '已装备「' + C.heroCards(techHero, p)[C.tactics(st, techHero).slot].name + '」')
    }
    // Shared fourth-card slot. The equipped token is independent of the
    // ending the player chose to remember in the character's own story.
    const emblems = {
      8: '<path d="M24 25Q4 26 9 15T29 22Q40 4 48 12T34 25L31 32M21 26C1 33 17 45 25 32L31 21L39 32C47 45 58 32 38 26M24 32L30 41L36 32M27 41L23 54M33 41L37 54M30 41V54"/><path fill="currentColor" d="M24 25L30 19 36 25 30 31Z"/>',
      13: '<g transform="rotate(-19 30 30)"><path d="M7 16H53V25A5 5 0 0 0 53 35V44H7V35A5 5 0 0 0 7 25Z M41 17V43"/><path d="M18 24Q25 19 30 24Q38 24 34 32Q33 39 26 37Q20 40 17 33Q12 28 18 24Z M27 26Q19 24 20 30T29 33Q35 24 24 29 M45 22H48M45 37H48"/></g>',
      18: '<g transform="rotate(9 30 30)"><rect x="10" y="7" width="40" height="46" rx="3" stroke-dasharray="4 4"/><rect x="14" y="11" width="32" height="38" rx="1"/><path fill="currentColor" d="M25 16L27 23 33 25 27 27 25 33 23 27 17 25 23 23Z M37 27L38 31 42 32 38 34 37 38 35 34 31 32 35 31Z"/><path d="M20 43L31 39L41 43"/></g>',
      32: '<path d="M8 33Q6 14 24 11C40 8 55 20 51 35Q48 42 44 47Q32 55 22 49Q10 47 8 33Z M19 44C9 29 18 18 30 18Q44 18 44 32Q43 43 31 43C20 43 19 26 30 26Q36 25 36 32Q34 37 29 33 M17 15L21 21M31 12L30 18M45 19L40 23M51 32L44 32M45 44L40 40M32 50L32 43"/>',
      38: '<path d="M28 19Q8 15 16 7Q24 4 30 17Q36 4 45 8Q50 16 32 19M24 17Q12 20 9 36M36 18Q47 19 52 11 M15 38Q20 35 20 30Q21 20 30 20Q39 20 40 30Q40 35 45 38L45 41H15Z M24 41Q24 48 30 48T36 41 M30 48V55M24 34H36"/><circle cx="30" cy="29" r="2" fill="currentColor"/>',
    }
    // One listener on this screen's section handles both modal and hand art.
    // Removing a failed image reveals the line drawing in the same viewBox.
    root.querySelector('.ft').addEventListener('error', (event) => {
      if (event.target.matches?.('.ft-emblem > image') || event.target.matches?.('.ft-engraving > img')) event.target.remove()
      if (event.target.matches?.('.lt-scene > img')) event.target.parentNode.remove()
    }, true)
    function emblem(id) {
      if (!emblems[id]) return icon('cards', 32)
      const source = ctx.asset('relic' + id + '.webp')
      const art = source ? `<image width="60" height="60" href="${escape(source)}"/>` : ''
      return `<svg aria-hidden="true" class="ft-emblem" width="48" height="48" viewBox="0 0 60 60" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${art}<g>${emblems[id]}</g></svg>`
    }
    const relicState = (id = p.deck) => C.relics(st, id)
    const wearing = (r) => r.options.find((o) => o.id === r.selected)
    let returnDeck,
      selectedRelic,
      pendingRelic = +ctx.relic
    let pendingAid = C.reserveCard(ctx.aid) ? ctx.aid : 0, selectedAid = 0, aidFrom = 'map'
    const borrowed = c => !!(view?.reserve && c.hero === view.reserve)
    function compareSlot(deck, r, choice, equipped) {
      const original = r.base
      const current = C.deckCards(deck, p)[r.slot]
      const before = equipped ? original : current
      if (before.id === choice.card.id) return cardList([before])
      const compare = (title, card) =>
        `<div><small>${title}</small><b>${el(card.element, card.element)} ${card.name}</b>
            <span>${basic(card)}</span><p>${card.desc}</p></div>`
      const source = before.id === original.id ? '原组牌' : before.pair?'合奏':before.hero ? by(before.hero).name+'援护' : '信物'
      const oldLabel = deckBy(deck).name + ' · ' + source
      return `<div class="ft-memento-diff">${compare(oldLabel, before)}${icon('next',18)}
        ${compare(!choice.unlocked ? '待解锁' : equipped ? '使用中' : '换入后', choice.card)}</div>`
    }
    function aidEntry() {
      const r = C.reserves(st)
      const eligible = r.options.filter(o => o.id && o.available).length
      const note = p.reserve ? by(p.reserve).name+' · '+C.reserveCard(p.reserve).name :
        p.cleared < 5 ? '通关 1-5 开放' : eligible ? eligible+' 人可选' : '试炼首胜或升到 2 级'
      return btn('reserves',icon('team',24)+'<b>伙伴援护</b><span>'+note+'</span>'+icon('next',16),'ft-memento-entry')
    }
    function aidDetails(id) {
      if (p.battle || puzzle) return
      const deck = aidFrom === 'deck' ? chosen : p.deck
      const r = C.reserves(st, deck)
      const slotIs = o => !!(!p.relic && !p.duet && r.selected === o.id)
      const eligible = r.options.find(o => o.id && o.available)
      const choice = r.options.find(o => o.id === id) || r.options.find(o => o.id && o.id === r.selected) || eligible || r.options[1]
      selectedAid = choice.id
      const summary = o => slotIs(o) ? '使用中' : !o.id ? '还原' : !o.owned ? '未结契' :
        o.active ? '已上阵' : o.available ? '可援护' : p.cleared < 5 ? '通关 1-5' : '待培养'
      const cards = r.options.map(o =>
        btn('aid-' + o.id, `<span class="ft-token">${halo}${o.id ? mini(o.id) : icon('cards',30)}</span>
          <b>${o.name}</b><small>${summary(o)}</small>`, 'ft-memento'+(o.available?'':' ft-dormant'),
          on(o === choice) + ` style="--ink:${tones[o.card.element]}"`)
      ).join('')
      const action = choice.available && !slotIs(choice)
      const train = choice.id && choice.owned && !choice.active && !choice.unlocked && p.cleared >= 5 && ctx.train
      const label = action ? (choice.id ? '换入援护牌' : '恢复原牌') : summary(choice)
      const help = !choice.id ? '各牌组恢复原本的第四张牌，保留已解锁的援护或信物。' :
        !choice.owned ? '通过契约召唤结识她。' : choice.active ? '已经在主队。先换下她，才能借用这张牌。' :
        p.cleared < 5 ? '通关 1-5 后开放。可以提前完成她的武器试炼。' :
        choice.available ? '她会借出这张牌。让她上阵时会自动恢复原牌。' :
        '完成她的武器试炼，或让她升到 2 级。'
      const proceed = train ? btn('aidtrain','前往试炼','ft-action ft-gold') :
        !choice.owned ? btn('summon','前往召唤','ft-action ft-gold') :
        btn('wearaid',label,'ft-action ft-gold',action?'':'disabled')
      pop('伙伴援护',`<p>替补可以借一张牌，换掉战术牌组的第四张。援护、主线信物和合奏只能选一项，切换牌组时保留。</p>
        <div class="ft-mementos ft-aid">${cards}</div>
        <div class="ft-memento-story">${choice.id?mini(choice.id):icon('cards',36)}
          <div><b>${choice.name}${choice.id && choice.owned ? '　Lv.'+choice.level+(choice.trained?' · 试炼完成':'') : ''}</b>
            <p>${help}</p></div></div>${compareSlot(deck,r,choice,slotIs(choice))}
        <footer>${btn('backaid',icon('back',16)+ (aidFrom === 'deck' ? ' 返回牌组' : aidFrom === 'party' ? ' 返回编队' : ' 返回地图'),'ft-tech-back')}
        ${proceed}</footer>`,'wide')
    }
    function backAid() {
      if (aidFrom === 'deck') decks(chosen)
      else if (aidFrom === 'party') lineup(chosen)
      else close()
    }
    function wearAid() {
      if (!C.equipReserve(st,selectedAid)) return
      save()
      if (page === 'map') map(stage.id)
      backAid()
      sfx('magic')
      if (aidFrom === 'map') toast(selectedAid ? '援护 · '+by(selectedAid).name+'「'+C.reserveCard(selectedAid).name+'」' : '已恢复原组牌')
    }
    if (p.battle && emblems[pendingRelic]) toast('本场牌组已锁定，返回远征地图后可查看信物')
    function relicEntry() {
      const r = relicState(),
        o = wearing(r)
      const total = r.options.filter((x) => x.id && x.unlocked).length
      const note = o.id ? o.name + ' · ' + by(o.hero).name : total ? '可选择信物' : '收录主线结局后可用'
      return btn(
        'relics',
        emblem(o.id) + `<b>主线信物</b><small>${total}/5</small><span>${note}</span>` + icon('next', 16),
        'ft-memento-entry',
        `style="--ink:${tones[o.card.element]}"`,
      )
    }
    function relicDetails(id) {
      const deck = returnDeck || p.deck
      const r = relicState(deck)
      const equipped = wearing(r)
      const choice = r.options.find((o) => o.id === id) || equipped
      selectedRelic = choice.id
      const ready = choice.unlocked && (!!p.duet || !!p.reserve || choice.id !== r.selected)
      const label = ready ? (choice.id ? '装备信物' : '恢复原牌') : choice.unlocked ? '正在使用' : '未收录'
      const list = r.options
        .map((o) => {
          const status =
            !p.reserve && !p.duet && o.id === r.selected ? icon('check', 14) + ' 已装备' : o.unlocked ? '可选择' : icon('lock', 14) + ' 未收录'
          return btn(
            'relic-' + o.id,
            `<span class="ft-token">${halo}${emblem(o.id)}</span>
                <b>${o.name}</b><small>${status}</small>`,
            'ft-memento' + (o.unlocked ? '' : ' ft-dormant'),
            on(o.id === choice.id) + ` style="--ink:${tones[o.card.element]}"`,
          )
        })
        .join('')
      const who = choice.hero ? by(choice.hero).name : ''
      const caption = choice.id
        ? `<span class="ft-heirloom" style="--ink:${tones[choice.card.element]}">${emblem(choice.id)}${mini(choice.hero)}</span>
            <div><b>${who} · ${choice.place}</b>　默契「${choice.skill}」${choice.current ? ' · 当前回忆' : ''}
             <p>${choice.unlocked ? choice.story : choice.requirement + '后解锁。'}</p></div>`
        : `${icon('cards', 30)}<div><b>恢复各套牌组的原牌</b><p>在主线邀约中收录结局，可以带回对应信物。装备信物不影响主线中选定的回忆。</p></div>`
      const diff = compareSlot(deck,r,choice,!p.duet && !p.reserve && choice.id === r.selected)
      pop(
        '主线信物',
        `<p>所有战术牌组共用一件信物。它会替换第 ${r.slot + 1} 张战术牌。${p.duet?'会撤下合奏牌。':p.reserve?'会撤下'+by(p.reserve).name+'的援护。':''}</p>
            <div class="ft-mementos">${list}</div>
            <div class="ft-memento-story">${caption}</div>${diff}
            <footer>${btn('backrelic', icon('back', 16) + (returnDeck ? ' 返回牌组' : ' 返回地图'), 'ft-tech-back')}
              ${btn('wearrelic', label, 'ft-action ft-gold', ready ? '' : 'disabled')}</footer>`,
        'wide',
      )
    }
    function openRelics() {
      returnDeck = chosen
      const r = relicState()
      const suggest =
        r.options.find((o) => o.id && o.current && o.unlocked) ||
        r.options.find((o) => o.id && o.unlocked) ||
        r.options[1]
      relicDetails(r.selected || suggest.id)
    }
    function backRelic() {
      if (returnDeck) decks(returnDeck)
      else close()
    }
    function wearRelic() {
      if (!C.equipRelic(st, selectedRelic)) return
      save()
      if (page === 'map') map(stage.id)
      backRelic()
      sfx('magic')
      if (!returnDeck) toast(selectedRelic ? '已装备「' + wearing(relicState()).name + '」' : '已恢复原组牌')
    }
    let workbench, mixMaster=0
    function mixPreview(action) {
      if (!workbench || p.battle) return
      if(action) workbench.select(action)
      pop('自组战术',workbench.render(),'atelier')
    }
    function compose(id, against=0) {
      if(p.battle || !['map','result'].includes(page) || p.cleared<C.weave.unlock) return
      mixMaster=against
      const target=against?C.masterStage(against):stage
      workbench=window.StarRuntime.atelier.begin(C,p,id,target,{
        icon,button:btn,stats:basic,engraving,emblem,colors:tones
      })
      mixPreview()
    }
    function applyDeck(id,mix,m=0) {
      if(!C.equipDeck(p,id,mix)) return
      workbench=null
      save()
      close()
      if (page === 'result') verdict(false)
      else map(stage.id)
      if(m) legend(m)
      sfx('magic')
    }
    function linksFor(d,locked) {
      if(locked || p.cleared<5) return ''
      if(p.cleared<C.weave.unlock)return `<div class="mk-locked">${icon('lock',14)} 通关 2-5 后，可从两套牌中自组战术</div>`
      const on=p.deck===d.id && p.mix
      return `<div class="mk-invite">
        ${btn('compose-'+d.id,icon('cards',20)+(on?'调整自组战术':'自组战术')+icon('next',14),'mk-edit')}
        ${on ? btn('plain','恢复'+d.name+'原组','mk-plain'):'<small>选「'+d.name+'」为主套，可搭配另一套牌</small>'}
      </div>`
    }
    function decks(id = p.deck) {
      chosen = id
      workbench = null
      const d = deckBy(id),
        locked = d.unlock > p.cleared
      const mixed = id===p.deck && p.mix
      pop(
        '战术牌组',
        `<div class="ft-equipment">${relicEntry()}${aidEntry()}${btn('ensemble',
          '<img class="cho-mark" alt="" src="'+ctx.asset('pair'+(p.duet||C.duets.team(p.team)||12)+'.webp')+'"><b>双人合奏</b><span>'+
          (p.duet?'已装备 · '+C.duets.card(p.duet).name:'双人邀约 · 曲目 '+C.duets.ids.filter(n=>C.duets.heard(st,n).length).length+' / 3')+
          '</span>'+icon('next',16),'ft-memento-entry')}</div><div class="ft-deckgrid">${C.decks
          .map((a) =>
            btn(
              'deck-' + a.id,
              icon('cards', 28) +
                `<b>${a.name}</b><small>${a.unlock > p.cleared ? icon('lock', 14) + ' ' + idLabel(a.unlock) + ' 解锁' : p.deck === a.id ? '正在使用' : '已解锁'}</small>`,
              'ft-deck',
              `style="--kit:${a.color}" ${on(a.id === id)}`,
            ),
          )
          .join('')}</div>
        ${linksFor(d,locked)}
        <h3>${mixed?deckTitle(p):d.name}</h3><p>${mixed?'主套一张，副套两张。第四格保留主套末牌、信物、合奏或援护。':d.desc}</p>${cardList(C.deckCards(id, p))}
        <footer><span>${locked ? '通关 ' + idLabel(d.unlock) + ' 解锁' : '战术牌与两位伙伴的技能牌混合抽取'}</span>
          ${btn(locked || id === p.deck ? 'close' : 'equip', locked ? '返回' : id === p.deck ? '完成' : '使用此牌组', 'ft-action ft-gold')}
        </footer>`,
        'wide',
      )
    }

    function matchups(active = '') {
      const table = Object.entries(C.strong)
        .map(
          ([a, vs]) => `<div>${el(a, a, 23)}<small>克制</small>
        ${vs.map((e) => el(e, e)).join('')}<b>${C.link(vs[0], a)}</b>${vs.includes(active) ? icon('check', 16) : ''}</div>`,
        )
        .join('')
      return `<div class="ft-matchups">${table}</div>`
    }
    const hasStars = () => view?.player?.energy !== undefined
    const full = who => view?.[who]?.energy === C.energy.max
    function energyManual() {
      const ready = page === 'play' && hasStars()
      const shown = ready ? view.hand[selected]?.element : ''
      return `<div class="ft-energy-doc">
        <p>${ready&&view.light?'巡夜中每更从零开始，换牌不消耗星能。':'从第 1-4 关起，星能可带到下一局，换牌和让局都不消耗。'}每出一张牌获得 1 格星能。与上张牌元素不同，再得 1 格。最多 3 格。</p>
        <p>满格时点「强化」预览，点「出牌」才会用掉 3 格，随后照常回能。普通出牌可保留满格。敌方满格必强化，用克制牌能削弱它的加成。</p>
        <table><thead><tr><th>属性</th><th>强化效果</th><th>被克制时</th></tr></thead><tbody>
        ${Object.keys(C.strong).map(e => `<tr class="${shown===e?'ft-picked':''}"><th>${el(e,e,16)}</th><td>${C.energy.effect(e,false).label}</td><td>${C.energy.effect(e,true).label}</td></tr>`).join('')}
        </tbody></table>
        ${ready ? `<p>我方 ${view.player.energy}/3　敌方 ${view.enemy.energy}/3　${full('enemy')?'本拍敌方必强化':'点击双方星能条可查效果'}</p>` : ''}
        </div>`
    }
    function energyBook() {
      pop('星能强化', energyManual() + `<div class="ft-choices">${btn('close', page === 'map' ? '返回地图' : '回到战斗','ft-action ft-gold')}</div>`)
    }
    function energyStrip(who,outcome) {
      if (!hasStars()) return ''
      const n = view[who].energy, next = outcome?.energy ?? n
      const enemy = who === 'enemy'
      const caption = full(who) ? enemy ? '必强化' : '已满' : '星能'
      const forecast = n===next ? '' : '→'+next
      const title = (enemy?'敌方':'我方')+'星能 '+n+'/3'+(forecast?'，本拍后 '+next:'')+'，'+caption+'，查看强化效果'
      return btn('energy',`<span>${caption}</span><i aria-hidden="true">${[1,2,3].map(v => `<b class="${v<=n?(v<=next?'lit':'used'):v<=next?'gain':''}"></b>`).join('')}</i><em>${n}${forecast}</em>`,
        'ft-energy'+(full(who)?' ft-energy-full':''), `title="${title}" aria-label="${title}"`)
    }
    function intentPower() {
      if (!full('enemy')) return ''
      const e = view.intent.element
      return `<p class="ft-star-intent">✦ 敌方强化 · ${C.energy.effect(e,false).label}<br>用${versus(e).join('或')}克制后 · ${C.energy.effect(e,true).label}</p>`
    }
    function rules() {
      if(mirror.battle())return mirror.rules()
      if(watch.inBattle())return watch.rules()
      pop(
        '远征手册',
        `<div class="ft-manuscript">
        ${canAsk()?btn('whisper',icon('team',20)+' 和伙伴试两张牌　Q '+icon('next',15),'ft-action ws-entry'):''}
        ${!puzzle && stage.master ? `<h3>传奇 · ${stage.title}</h3><p>${stage.rule}。</p>` : ''}
        <h3>先赢两局</h3><p>${C.rules[0]}${stage.master ? legends.tie : C.rules[1]+'双方同时归零也比剩余护盾。'}</p>
          <p>点手牌可预览双方生命，再按「出牌」。也可以把牌向上拖至战场直接打出。点敌牌查看效果。</p>
        <h3>克制加 3 攻，换元素触发连携</h3>
        <p>看敌牌选克制，看自己上张牌选连携。两种加成都能同时生效。</p>
        ${matchups()}
        ${!puzzle && (page === 'map' || hasStars()) ? '<h3>星能强化 · 1-4 起生效</h3>' + energyManual() : ''}
        <h3>格挡与蓄势</h3><p>${C.rules[4]}${C.rules[5]}</p>
        <h3>留牌与换牌</h3><p>${C.rules[6]}${C.rules[7]}</p>
        <p>让局也会让敌人保住亮出的牌。本局难守时，「提示」可能建议用一张普通牌耗掉敌方强招，给下一局留出补牌空间。</p>
        <p>${puzzle ? '残局使用借来的搭档和牌组，独立计算首次解题奖励。' : C.rules[8] + ' 每章首领复战胜利再得 1 封契约信。'}</p>
        <h3>专属战术</h3>
        <p>地图上点「专属战术」，可为紫弦、璃歌和绯雪各替换一张技能牌。收录她的私笺可开启回忆牌，好感达到 12 可开启誓约牌。通关 1-5、3-5 也能分别解锁。从 1-3 起还可在胜场达成招式目标，回应归航邀约解锁追潮、归灯。打出新牌并获胜，每张首次额外好感 +2。</p>
        <h3>双人合奏</h3><p>在「战术牌组」或「回忆长廊」和两位伙伴赴约，收录任一尾声就能装备合奏牌。它与信物、援护共用第四张战术牌。上一拍的元素决定合奏额外效果，队伍站位不影响出牌。也可在曲目下方挑战两拍残局。</p>
        <p>点「对照」可并排比较所有手牌。选好基准后，再点另一张牌或切换强化，查看拍后生命、余盾和蓄势等差别。选用后仍需确认出牌。</p>
        <small>数字键选牌，C 键打开对照，${hasStars()?'B 键切换强化，':''}回车出牌，Esc 返回。${puzzle ? '退出残局后本题重置。' : '暂停后可暂离，重新进入时接着打。'}</small></div>`,
      )
    }
    function pause() {
      if(branch)return replayAction('menu')
      if(mirror.battle())return mirror.pause()
      if(watch.inBattle())return watch.pause()
      pop(
        '暂停战斗',
        `<p>第 ${view.round} 局 · 第 ${view.turn} 拍　${stage.name}</p>
        <p>暂离会保留战局，下一次进入远征时继续。</p>
        ${P ? btn('atlas', starIcon + ' 星盘残局 <small>保留本场，另开一题</small>' + icon('next', 16), 'pz-interlude') : ''}
        <div class="ft-choices">
          ${(ctx.review?btn('showcase','返回试演','ft-action'):btn('home', '暂离回大厅', 'ft-action')) + btn('retreat', '放弃此战', 'ft-action') + btn('close', '继续战斗', 'ft-action ft-gold')}
        </div>`,
      )
    }
    const current = (side) =>
      [side.shield ? '盾 ' + side.shield : '', side.charge ? '蓄势 +' + side.charge : '']
        .filter(Boolean)
        .join('　')
    function meter(who, outcome, previous) {
      const s = view[who],
        left = who === 'player'
      const width = (hp) => (100 * hp) / s.maxHp + '%'
      const pulse =
        previous && previous.hp !== s.hp
          ? `--before:${width(previous.hp)};--flash:${s.hp < previous.hp ? 'var(--red)' : 'var(--mint)'}`
          : ''
      const projected = (key, label) => {
        if (outcome && outcome[key] !== s[key]) return label + s[key] + '→' + outcome[key]
        return s[key] ? label + s[key] : ''
      }
      const wins = view.light ? watch.score(who) : s.wins
      return `<div class="ft-meter ft-${who}${pulse ? ' ft-hptick' : ''}" style="${pulse}">
        <div class="ft-meterline">
          <b>${left ? '我方' : '敌方'}</b><span class="ft-gems" aria-label="已胜 ${wins} ${view.light?'更':'局'}"><i class="${wins > 0 ? 'ft-filled' : ''}"></i><i class="${wins > 1 ? 'ft-filled' : ''}"></i></span>
          <strong>${s.hp}${outcome ? '<em> → ' + outcome.hp + '</em>' : '<small> / ' + s.maxHp + '</small>'}</strong>
        </div>
        <div class="ft-life"><i style="width:${width(s.hp)}"></i>${outcome ? `<b style="width:${width(outcome.hp)}"></b>` : ''}</div>
        <div class="ft-buffs">${s.last ? el(s.last, '上张' + s.last, 15) : ''}
          <span>${projected('shield', icon('shield', 16))}</span>
          <b>${projected('charge', '蓄势 ')}</b>
          ${energyStrip(who,outcome)}</div>
      </div>`
    }
    function score(outcome, previous) {
      return (
        meter('player', outcome?.player, previous?.player) +
        `<div class="ft-turn"><b>${view.light?watch.title():'第 '+view.round+' 局'}</b><small>${view.turn} / ${view.maxTurns} 拍</small></div>` +
        meter('enemy', outcome?.enemy, previous?.enemy)
      )
    }
    // Etch a distinct silhouette behind each skill family. Kept in the
    // renderer so rules and replay data need no presentation-only fields.
    const etchings = {
      strike:'M-16 80 113 4 4 76 97 26 -6 96 M22 9 75 97 33 12',
      pierce:'M6 93 97 3 46 88 75 32 3 85 M-7 64 98 13 12 74',
      pursue:'M-5 42Q55 40 115 -3L91 20 M-4 67Q74 47 104 19L92 41 M-9 99Q77 62 105 42L52 81',
      ward:'M50 1 93 20 87 68 50 100 13 68 7 20Z M50 8 86 24 81 65 50 92 19 65 14 24Z M-2 8 50 37 102 8',
      restore:'M50 97Q4 60 50 2Q96 60 50 97Z M50 95Q5 87 2 29Q48 50 50 95Q95 87 98 29Q52 50 50 95Z M5 69Q50 85 95 69',
      windup:'M-12 46C18 8 116 9 89 46S-16 95 4 56 111 14 112 63 M-11 88Q23 32 108 26',
      crest:'M50 90 1 52 22 56 0 35 19 41 -5 9 50 41 105 9 81 41 100 35 78 56 99 52Z M50 0 72 49 50 100 28 49Z'
    }
    function skillPlate(pose) {
      return `<svg class="ft-skyseal" aria-hidden="true" viewBox="0 0 100 100" fill="none" stroke="currentColor" stroke-width=".58">
        <circle cx="50" cy="50" r="39"/><circle cx="50" cy="50" r="44" stroke-dasharray=".6 2.28" stroke-width="2"/>
        <path d="${etchings[pose] || etchings.crest}" fill="currentColor" fill-opacity=".15"/>
        <path d="M17 24l2 7 6 2-6 1-2 7-1-7-6-1 6-2zM79 55l2 8 7 2-7 2-2 8-2-8-7-2 7-2z" stroke="none" fill="#fff"/>
      </svg>`
    }
    function card(c, i, enemy = false) {
      const { element: e, hero } = c
      const relic = c.kind === '信物'
      const source = hero ? by(hero).name + (borrowed(c) ? '援护' : '') : c.pair?'双人合奏':relic ? by(c.owner).name + '的信物' : ''
      const good = !enemy && C.strong[e].includes(view.intent.element)
      const chain = !enemy && C.link(view.player.last, e)
      const tactic = !hero && !enemy
      const raised = enemy && full('enemy')
      const title = (raised ? '强化 · ' : '') + (source ? source + ' · ' : '') + c.name + '　' + e + '　' + basic(c) + '　' + c.desc
      const art = enemy && !stage.tier
        ? foe(stage, true)
        : hero && !enemy ? skillPlate(face.pose(c))
        : hero
          ? `<img class="ft-face" src="${img(hero)}" alt="" draggable="false" style="${face.focus(hero)}">`
          : halo + (relic ? emblem(c.venue) : engraving(c))
      const type =
        enemy ? ' ft-enemycard'+(stage.tier&&!hero?' ft-tactic':'') : c.kind === '绝技'
          ? ' ft-ace'
          : c.kind === '结契'
            ? ' ft-bond'
            : tactic
              ? ' ft-tactic'
              : ''
      const sing=!!c.pair && !!C.duets.effect(c.pair,view.player.last)
      const choose = sing?(good?'克制 · 合奏':chain?'连携 · 合奏':'合奏'):good && chain ? '克制 · 连携' : good ? '克制' : chain ? '连携' : ''
      return btn(
        enemy ? 'intent' : 'card-' + i,
        `<span class="ft-print"${hero&&!enemy?' data-pose="'+face.pose(c)+'"':''}>${art}</span>
        ${!enemy && !puzzle && p.trim ? trophies.frame(p.trim) : ''}
        <span class="ft-crystal">${glyph(e, 19)}<small>${e}</small></span>
        <span class="ft-ident">${hero ? by(hero).name : enemy ? (raised?'强化':'敌技') : c.pair?'合奏':relic ? '信物' : '战术'}</span>
        ${hero ? `<span class="ft-cue" data-actor="${by(hero).name}">${face.cue(c)}</span><span class="ft-sigil">${engraving(c)}</span>`:''}
        ${c.kind === '绝技' ? '<i class="ft-ultimate">绝</i>' : c.kind === '结契' ? '<i class="ft-ultimate">契</i>' : borrowed(c) ? '<i class="ft-ultimate">援</i>' : ''}
        <span class="ft-inscription"><b>${c.name}</b><span>${basic(c)}</span></span>
        ${choose ? `<em class="ft-favor${good ? ' ft-good' : ''}">${choose}</em>` : ''}`,
        'ft-card' + type + (raised?' ft-foe-boost':'') + (c.pair ? ' ft-pair' : '') + (relic ? ' ft-keepsake' : '') + (recommended === i && !enemy ? ' ft-suggest' : ''),
        `style="--el:${tones[e]};--n:${i};--r:${enemy ? 0 : i - (view.hand.length - 1) / 2}" title="${title}" aria-label="${enemy ? '敌方意图' : '手牌 ' + (i + 1)} ${title} ${choose}" ${!enemy ? on(i === selected) : ''}`,
      )
    }
    function pit() {
      const pair = view.team
        .map(
          (id) =>
            `<span class="ft-ally" style="--h:${tint(id)};${face.focus(id)}"><img src="${img(id)}" alt=""><b>${by(id).name}</b></span>`,
        )
        .join('')
      const intent = view.intent
      const response = versus(intent.element).join('、') + '克' + intent.element
      const note = `<span>${intent.desc}</span>`
      const top =
        puzzle && view.canSwap
          ? '可换入 · ' + P.top(puzzle)[0].name
          : deckTitle(view) + ' · 余 ' + view.player.remaining + ' 张'
      const remaining = view.light ? '余 ' + view.player.remaining + ' 张' : top
      return `<div class="ft-pit">
        ${btn('pile', `<span class="ft-fan">${pair}</span><span>${icon('cards', 17)} ${remaining}</span>`, 'ft-allies', 'aria-label="查看我方牌库与增益，' + top + '"')}
        ${btn('brief', stamp(stage) + (!view.light && stage.rule ? `<span class="ft-law">${stage.tier?(intent.hero?by(intent.hero).name+' · '+by(intent.hero).weapon:cardOrigin(intent)+' · 战术牌'):stage.master?'传奇 · '+trophies.describe(stage.id).short:stage.rule}</span>` : ''), 'ft-beast', stage.tier?'aria-label="查看对手和打法"':'aria-label="敌情与首领特性"')}
        <div class="ft-intent"><small>${full('enemy')?'✦ 强化意图':icon('eye', 17)+' 本拍意图'}</small>${card(intent, -1, true)}
          ${btn('intent', note + `<b>${response} ${icon('info', 14)}</b>`, 'ft-answer', 'aria-label="查看克制关系，' + response + '"')}</div>
        ${view.light?watch.banner():''}
        <div class="ft-effects" aria-live="polite"></div>
      </div>`
    }
    const rescueDeal=ctx.launch==='rescue'&&ctx.review?p.battle:null
    const rescuing=()=>!!rescueDeal&&p.battle===rescueDeal&&!puzzle&&!branch&&view.canSwap
    function forecast(outcome) {
      if (!outcome) {
        if(rescuing()&&!advice)return btn('stock-rescue','<b>绯雪 · 还记得牌底的「踏枝」吗？</b><small>点此试算两张余牌，再决定要不要换牌 '+icon('next',14)+'</small>','ft-guide st-rescue')
        if (puzzle) {
          const text = view.canSwap ? '换牌可抽到「' + P.top(puzzle)[0].name + '」' : '本局换牌已用'
          return `<div class="ft-guide"><b>${view.player.wins > view.enemy.wins ? '已领先一局，取胜即可破局' : '决胜局 · 还剩 ' + (view.maxTurns - view.turn + 1) + ' 拍'}</b>
            <small>${escape(advice || text + '，点「提示」查看思路。')}</small></div>`
        }
        if(view.light && !full('player') && !full('enemy')){
          const latest=C.relay.lights[view.light.at(-1)]
          return `<div class="ft-guide"><b>${latest.name} · ${latest.text}</b><small>${escape(advice || (stage.rule || '灯规双方共享，点灯查看对手牌组。'))}</small></div>`
        }
        if (stage.master && view.turn===1 && !full('player') && !full('enemy')) {
          return `<div class="ft-guide"><b>${stage.title} · ${trophies.describe(stage.id).caption}</b><small>${escape(advice || stageBy(stage.id).rule)}</small></div>`
        }
        if (stage.tier && view.turn===1 && !full('player') && !full('enemy')) {
          return `<div class="ft-guide"><b>${stage.title} · ${stage.team.map(id=>by(id).name).join(' / ')}</b><small>${escape(advice||stage.tip)}</small></div>`
        }
        if (!advice && !full('player') && !full('enemy') && stage.id<=5 && stage.id===p.cleared+1 && canAsk())
          return window.StarRuntime.whisper.invite(view,deskArt,stage.id===1)
        if (hasStars() && (full('player') || full('enemy') || view.stageId === C.energy.unlock)) {
          const msg = full('enemy') ? '用'+versus(view.intent.element).join('或')+'牌克制，削弱敌方强化'
            : '每张牌 +1，连携再 +1。星能可留到下局。'
          const title = full('player') ? (boost ? '强化已选，点手牌预览' : '星能已满，选牌后可点「强化」')
            : full('enemy') ? '敌方将强化 · '+C.energy.effect(view.intent.element,false).label : '打出不同元素，积攒星能'
          return `<div class="ft-guide"><b>${title}</b><small>${escape(advice || msg)}</small></div>`
        }
        const first = view.stageId === 1 && !p.cleared
        const title = first ? '看右侧本拍意图，点一张手牌' : '选择手牌，预览交锋'
        const lesson = first
          ? '每局四拍，比剩余生命。先赢两局取胜。'
          : view.turn === 4
            ? '最后一拍，优先保住生命领先。'
            : view.player.last
              ? '切换元素可连携，克制敌方元素额外加 3 攻。'
              : '每局可以换一张牌，换牌不消耗回合。'
        return `<div class="ft-guide"><b>${title}</b><small>${escape(advice || lesson)}</small></div>`
      }
      const c = view.hand[selected],
        a = outcome.player,
        e = outcome.enemy
      const name = c.hero || c.owner ? by(c.hero || c.owner).name : cardOrigin(c)
      const chain = C.link(view.player.last, c.element)
      const tags = a.tags.map((t) =>
        (t === chain ? t.replace(' · ', '连携 ').replace('并穿盾', '穿盾') : t).replace(' +', '+'),
      )
      const tie = tiedScore(outcome)
      const verdict = tie || (outcome.winner ? (outcome.winner === 'player' ? '本局胜' : '本局负') : '')
      const starNote = full('enemy') ? (e.power===1?'敌方强化受克':'敌方强化') : ''
      const release = full('player') && !boost ? '可强化 '+C.energy.effect(c.element,C.strong[view.intent.element].includes(c.element)).label : ''
      const ordinary = tags.filter(t=>!t.includes('星能') && !t.includes('强化受克'))
      const important = tags.filter(t=>t.includes('星能') || t.includes('强化受克'))
      const reason = chronicle.tip(a,e)
      const lit=(a.lit||[]).map(k=>C.relay.lights[k].tag)
      const opposing=(e.lit||[]).map(k=>'敌'+C.relay.lights[k].tag)
      // When the guard explanation already shows our reflected damage, leave it
      // off the tag list. An enemy counter and our own can still both matter.
      const remaining = ordinary.filter(t=>!lit.includes(t) && !(reason.startsWith('我方格挡') && t==='反伤 '+a.reflected))
      const enemyEdge=e.tags.includes('克制 +3')?'敌方克制 +3 攻':''
      const messages = [...lit,...opposing,enemyEdge,reason,...important,release,starNote,...remaining].filter(Boolean)
      const effects = messages.length ? messages.join(' · ') : c.desc
      const tip = advice || [verdict, effects].filter(Boolean).join(' · ')
      const tutorial=!puzzle && !p.cleared && view.stageId===1 && view.turn===1 && view.round===1
      const caption = tie
        ? `<em class="ft-tie ${outcome.winner === 'player' ? 'ft-tie-win' : ''}">${tie}</em><span> · ${escape(advice || effects)}</span>`
        : escape(tip)
      return btn(
        'detail',
        `<span class="ft-forecast">
        <b>${el(c.element)} ${name} · ${c.name} <small>${borrowed(c)?'援护':['绝技', '结契', '信物'].includes(c.kind) ? c.kind : ''}</small></b>
        <span class="ft-exchange">我方伤敌 <strong>${a.damage}</strong>　敌方伤我 <strong>${e.damage}</strong></span>
        <small>${caption} <em class="ft-see">${tutorial?'看算式':'算式'}</em>${icon('info', 14)}</small>
      </span>`,
        'ft-foretell',
        `aria-label="${name}的${c.name}，我方伤敌${a.damage}，敌方伤我${e.damage}。${escape(tip)}，查看双方结算明细"`,
      )
    }
    function releaseButton(out) {
      const text=boost?'强化出牌':'出牌'
      const label=icon('blade',20)+' '+text
      if(!out?.winner)return btn('play',label,'ft-action ft-gold',selected<0?'disabled':'')
      // A pierced shield remains on the board. Carry the actual verdict to
      // the point of release, even if the small-print calculation is clipped.
      const a=out.player,b=out.enemy
      const win=out.winner==='player'
      const verdict=win?'胜':'负'
      const note=a.hp!==b.hp?(win?'拿下本局':'输掉本局'):
        a.shield!==b.shield?'余盾判'+verdict:
        a.overkill!==b.overkill?'溢伤判'+verdict:'同分判'+verdict
      return btn('play','<span>'+text+'</span><small>'+note+'</small>',
        'ft-action ft-gold ft-outcome '+(win?'ft-take':'ft-lose'),
        'aria-label="'+text+'" aria-description="'+(tiedScore(out)||note)+'"')
    }
    function controls(out) {
      return (
        btn('hint', icon('draw', 19) + (stage.tier&&stage.tier!=='spar'?' 对策':' 提示'), 'ft-tool', 'title="查看出牌提示（H）"') +
        btn('compare',icon('scales',19)+' 对照','ft-tool','aria-label="手牌对照" title="逐张比较拍后数值（C）"') +
        btn(
          'swap',
          icon('arrows', 18) + (view.canSwap ? ' 换牌' : ' 已换牌'),
          'ft-tool',
          view.canSwap ? 'title="所选牌放到牌堆底，再抽一张（S）"' : 'disabled',
        ) +
        (view.light ? btn('watchactive',icon('eye',17)+' 灯规','ft-tool') : btn('pass', '让局', 'ft-tool', view.canPass ? 'title="让出本局，保留手牌（P）"' : 'disabled')) +
        (full('player') ? btn('boost','<span aria-hidden="true">✦</span>' + (boost?'已强化':'强化'), 'ft-tool ft-boost', on(boost)+' title="切换强化，出牌时消耗 3 格星能（B）"') : '') +
        releaseButton(out)
      )
    }
    function preview() {
      arena.select(view.hand[selected] || null)
      const out = selected < 0 ? null : project(selected, boost)
      q('score').innerHTML = score(out)
      if (view.light) root.querySelectorAll('[data-lamp]').forEach(node=>{
        const key=node.dataset.lamp
        const ours=out?.player.lit?.includes(key), theirs=out?.enemy.lit?.includes(key)
        node.querySelector('b').textContent=ours?(theirs?'双方':'我'):theirs?'敌':''
        node.dataset.kind=ours?(theirs?'both':'ours'):theirs?'theirs':''
      })
      q('readout').innerHTML = forecast(out)
      q('control').innerHTML = controls(out)
      area.classList.toggle('ft-preboost', boost && selected < 0)
      root.querySelectorAll('.ft-hand .ft-card').forEach((b, i) => {
        b.setAttribute('aria-pressed', String(selected === i))
        b.classList.toggle('ft-suggest', recommended === i)
        b.classList.toggle('ft-charged', boost && selected === i)
      })
    }
    function selectCard(i, tip = '', use = boost && (selected < 0 || selected === i)) {
      if (!view?.hand[i] || view.phase !== 'play') return
      boost = Boolean(use && full('player'))
      selected = i
      advice = tip
      recommended = -1
      preview()
    }
    let compared=null
    // The conversation holds only a public view. Choosing an answer must
    // still refer to the same turn, hand, intent and charge toggle.
    function canAsk(){
      return page==='play'&&!puzzle&&!!view?.intent&&!view.light&&!view.master&&!stage.tier&&view.hand.length>=2
    }
    let quiz=null
    function ask(action,value){
      if(!canAsk())return
      const source=window.StarRuntime.whisper
      if(!action){
        const items=source.lessons(view,C,boost)
        if(!items.length)return comparePanel()
        quiz={board:view,boost,items,at:0}
      }else if(!quiz||!dialog.open||quiz.board!==view||quiz.boost!==boost)return
      const q=quiz
      if(action==='choose'&&(value===0||value===1)){
        q.answer=value
        sfx(q.items[q.at].correct===value?'magic':'page')
      }else if(action==='next'){
        q.at=(q.at+1)%q.items.length
        delete q.answer
      }else if(action==='keep'&&q.answer!==undefined){
        const option=q.items[q.at].pair[value]
        if(!option||view.hand[option.index]?.id!==option.card.id)return close()
        close()
        selectCard(option.index,'',option.use)
        area.querySelector('[data-ft="play"]')?.focus?.({preventScroll:true})
        return
      }
      pop('牌桌耳语',source.render(view,q.items,q.at,q.answer,deskArt),'whisper')
    }
    function comparePanel(action,n) {
      if (page!=='play' || !view?.intent) return
      if(!action)compared=window.StarRuntime.compare.begin(view,selected,boost,C.rehearse)
      const comparison=compared
      if(!comparison||action&&(!comparison.isCurrent(view)||!dialog.open))return
      if(action==='use'){
        const pick=comparison.pick()
        if(view.hand[pick.index]?.id!==pick.id || pick.boost&&!full('player'))return close()
        close()
        selectCard(pick.index,'',pick.boost)
        area.querySelector('[data-ft="play"]')?.focus?.({preventScroll:true})
        return
      }else if(action)comparison.actions[action]?.(n)
      pop('手牌对照',comparison.render({...reportArt,progress:compass.change,stockLink:stockLink('hand')}),'compare')
    }
    function detail() {
      const out = project(selected, boost)
      if (!out) return
      const explain = (key, c, label) => {
        const a = out[key]
        return `<article><h3>${face.art(c)?engraving(c):''}${label} · ${c.name} ${el(c.element, c.element)}</h3>
          <p>${basic(c)}　${c.desc}</p>
          <div class="ft-perks">${perks(a.tags)}</div>
          <p>${chronicle.amount(a,key==='player'?out.enemy:out.player)}</p>
          <p>自身格挡 ${a.blocked}　实际治疗 ${a.heal}</p>
          <b>拍末生命 ${a.hp}　剩余盾 ${a.shield}　蓄势 ${a.charge}${hasStars()?'　星能 '+a.energy:''}</b></article>`
      }
      const tie = tiedScore(out)
      const compare = (label, use, f) => {
        return `<tr class="${use===boost?'ft-picked':''}"><th>${label}</th><td>${f.player.hp} / ${f.enemy.hp}</td><td>${f.player.shield} / ${f.enemy.shield}</td><td>${f.player.charge}</td><td>${f.player.energy}</td></tr>`
      }
      const base = full('player') && boost ? project(selected, false) : out
      const raised = full('player') && !boost ? project(selected, true) : out
      pop(
        '交锋预览',
        (tie ? '<h3>' + tie + '</h3><p class="rc-tie">'+chronicle.decider(out)+'</p>' : '') +
          (full('player') ? `<div class="ft-energy-doc"><table><thead><tr><th>拍末</th><th>我 / 敌生命</th><th>我 / 敌盾</th><th>蓄势</th><th>星能</th></tr></thead>
          <tbody>${compare('普通',false,base)}${compare('强化',true,raised)}</tbody></table>
          <div class="ft-advantage"><span><b>强化后</b> ${chronicle.gain(base, raised).split('　').map(label=>'<span>'+escape(label)+'</span>').join('　')}</span>
            ${btn('flipboost',boost?'改为普通':'改为强化','ft-tool','title="返回手牌，暂不出牌"')}</div></div>` : '') +
          explain('player', view.hand[selected], '我方') + seal + explain('enemy', view.intent, '敌方')+
          btn('compare',icon('scales',18)+' 对照所有手牌','ft-action hc-link'),
      )
    }
    function inspectIntent() {
      const c = view.intent,
        link = C.link(view.enemy.last, c.element)
      pop(
        '本拍意图',
        `<div class="ft-reading">${foe(stage, true)}<div>
        <h3>${el(c.element, c.element)} ${c.name}</h3><p>${basic(c)}　${c.desc}</p>
        <p>${[current(view.enemy), link, stage.rule].filter(Boolean).join('　')}</p>${intentPower()}
        <p>推荐用 ${versus(c.element)
          .map((e) => el(e, e))
          .join(' ')} 克制</p>
        </div></div><h3>克制加 3 攻，换元素触发连携</h3>
        ${matchups(c.element)}
        <p>勾选的元素克制本拍敌牌。选中手牌后，点手牌上方的伤害数字，查看双方的结算明细。</p>`,
      )
    }
    // Neither the draw pile nor the opponent's hand enters the what-if tool.
    function inventory(){
      const known=branch?.deck() || {tactics:active().tactics,used:active().player.used}
      const recipe={...view,tactics:known.tactics}
      return {recipe,used:known.used}
    }
    function stockLink(from){
      if(puzzle||page!=='play'||!view?.intent||!view.canSwap)return ''
      return btn('stock-'+from,'余牌试算',from==='hand'?'ft-tool st-check':'ms-proof','aria-label="余牌试算"')
    }
    function stock(from){
      if(!stockLink(from)||(from==='rescue'?!rescuing():!dialog.open))return
      const {recipe,used}=inventory()
      const roster=view.team.flatMap(id=>C.heroCards(id,recipe)).concat(C.deckCards(view.deck,recipe))
      const tools=window.StarRuntime.compare
      const data=tools.stock(view,roster,used,C.strong,C.rehearse)
      if(!data)return toast('本拍没有可试算的余牌')
      const back=from==='hand'?btn('cback','回到手牌对照','ft-action ft-gold'):from==='rescue'?
        btn('close','回到战场','ft-action ft-gold'):btn('pile','回到牌库','ft-action ft-gold')
      const clue=rescuing()?'<p class="st-clue">第二局换下的「踏枝」排在牌底。现在只剩两张，先抽到的会是哪张？回到战场，选中手牌后可点「换牌」。</p>':''
      pop('余牌试算',tools.renderStock(data,view,reportArt)+clue+back,'stock')
    }
    function pile() {
      const {recipe:b,used:played}=inventory()
      const d=deckBy(view.deck)
      const hand = new Set(view.hand.map((c) => c.id))
      const used = new Set(played)
      const location = (id) =>
        hand.has(id) ? '<em class="ft-held">在手</em>' :
        used.has(id) ? '<em class="ft-used">已出</em>' : '<em class="ft-stock">余牌</em>'
      pop(
        '我方牌库',
        `<p class="ft-totals"><b>在手 ${hand.size}</b>　已出 ${used.size}　余牌 ${view.player.remaining}　${view.canSwap ? '可换牌一次' : '本局已换牌'}</p>
        <p>${view.bonus ? '开场护盾 +' + view.bonus + '　' : ''}${current(view.player)}</p>
        ${puzzle ? '<h3>残局牌序 · 从上到下</h3>' + cardList(P.top(puzzle, view.player.remaining)) : ''}
        <p>整套牌按来源列出，含手牌与已出牌。${puzzle ? '' : '余牌顺序未知。'}</p>${stockLink('pile')}
        ${view.team.map((id) => `<h3>${by(id).name} · ${by(id).weapon}</h3>${cardList(C.heroCards(id, b), location)}`).join('')}
        <h3>${deckTitle(view)} · 战术牌${view.duet?' · 双人合奏':view.relic ? ' · 含主线信物' : view.reserve ? ' · '+by(view.reserve).name+'援护' : ''}</h3>${cardList(C.deckCards(d.id, b), location)}`,
        'wide',
      )
    }
    function battle(index = -1, keep = false) {
      compared=null
      quiz=null
      pastWatch=null
      if (page !== 'play') area.scrollTop = 0
      page = 'play'
      boost = Boolean(keep && full('player'))
      selected = index
      advice = ''
      recommended = -1
      const first = !puzzle && !p.cleared && view.stageId === 1 && view.round === 1 && view.turn === 1 && index < 0
      if (first) {
        const hint = branch ? branch.hint() : C.hint(p.battle)
        if (hint?.type === 'play') recommended = hint.index
      }
      area.className = 'ft-view ft-fight' + (puzzle ? ' pz-fight' : '') + (hasStars()?' ft-stars':'') + (view.light?' sw-fight':'')
      area.innerHTML = `${header(true)}
        <div class="ft-score"></div>${pit()}
        <div class="ft-desk">
          <div class="ft-floor" aria-hidden="true"></div>
          <div class="ft-readout" aria-live="polite"></div>
          <div class="ft-hand" aria-label="我方手牌">${view.hand.map((c, i) => card(c, i)).join('')}</div>
          <div class="ft-control"></div>
          <div class="ft-flourish" aria-hidden="true"></div>
        </div>`
      director.attach()
      if (!reduced()) arena.show(view, {
        container: q('pit'), party: q('fan'), enemy: q('beast'), intent: q('enemycard'),
      })
      else arena.suspend()
      preview()
    }
    function start(legendId = 0) {
      if (p.battle || puzzle) return
      close()
      ctx.clearToast?.()
      const b = C.challenge(st, legendId || stage.id, level, undefined, !!legendId)
      if (!b) return toast('请确认队伍和关卡已解锁')
      clearReplay()
      debrief = null
      finalFrames = []
      save()
      view = C.view(b)
      backdrop(view.stage)
      ctx.scene?.({ battle: true, boss: !!stage.boss, chapter })
      sfx('magic')
      battle()
    }

    let finalFrames=[], trial
    const reportArt = {
      icon,mark:glyph,colors:tones,button:btn,stats:basic,
      art:c=>c.kind==='信物'?emblem(c.venue):engraving(c)
    }
    const deskArt={...reportArt,img,name:id=>by(id).name}
    let pastWatch=null
    const frames = () => branch ? branch.review() : puzzle ? [] : pastWatch ? C.review(pastWatch) : active() ? C.review(active()) : finalFrames
    const compass=window.StarRuntime.compass({
      p,marks:C.marks,asset:ctx.asset,icon,button:btn,pop,
      warning:s=>window.StarRuntime.markWarning(C,p,s),
      alternatives:s=>window.StarRuntime.colorOptions(C,p,s),
      current:()=>({page,stage,view,result,records:frames,puzzle:!!puzzle||!!branch,
        absent:page==='result'?!finalFrames.length:!!p.battle?.player.used.length&&!p.battle.trace}),
    })
    function focusBeat() {
      const finished=pastWatch || (page==='result'?view:null)
      if(!finished || finished.phase!=='done')return null
      const records=frames(), win=finished.winner==='player'
      const single=chronicle.hinge(records,win,C.rehearse)
      return (!win && single?.kind!=='win' && C.closingReview(records)) || single
    }
    function turningPoint() {
      const h=focusBeat()
      return h?btn('turning',`<strong>第 ${h.round} 局 · 第 ${h.turn} 拍</strong>
        <span>${escape(h.text)}</span><b>试算 ${icon('next',15)}</b>`,'rc-hinge'):''
    }
    function report() {
      trial=null
      pop((branch?'练习 · ':pastWatch?.tier || !pastWatch&&stage?.tier?'牌会 · ':'')+'交锋记录',turningPoint()+chronicle.list((pastWatch||view).log,frames(),reportArt),'report')
    }
    function inspectBeat(id,h) {
      const records=frames()
      if(!records[id])return
      const pair=records[id].turn===3 && (pastWatch || page==='result') ?
        {probe:(index,boost)=>C.closeTable(records,id,index,boost),prefer:h?.closing}:undefined
      trial=chronicle.open(records[id],id,records.length,C.rehearse,reportArt,pair)
      if(trial&&h) {
        trial.select(String(h.index))
        if(records[id].boost!==h.boost)trial.select('boost')
      }
      if(trial)pop('逐拍复盘',trial.render(),'trial')
    }
    function tryMove(id) {
      if(!trial || !dialog.open)return
      trial.select(id)
      pop(trial.paired?'推演末拍':'逐拍复盘',trial.render(),'trial')
    }
    // Commit the outcome before animating so a reload during a hit never
    // discards a won match or lets it grant its reward twice.
    function settle() {
      if (puzzle) {
        result = { first: view.winner === 'player' && !!ctx.puzzleWin(puzzle.board.id) }
        return
      }
      finalFrames=C.review(p.battle)
      const decision = C.finish(p)
      const gain = decision.win ? ctx.win(decision.stageId, view.team.slice(), decision,finalFrames) : null
      result = { ...decision, ...gain }
    }
    function showGrowth({ first, growth, xp, bond,homeward=[] }) {
      if (!growth) return `<p>${first ? '首通' : '复战'} · 经验 +${xp}　好感 +${bond}</p>`
      const rank = window.StarRuntime.progression.rank
      const cards = growth.map(({id, from, to, bonus, learned, bond: affinity}) => {
        const scenes=homeward.filter(code=>Math.floor(code/10)===id),scene=scenes.at(-1)
        const offer=scene&&C.homeward.list(st,id).find(v=>v.code===scene)
        const up = rank(to) > rank(from)
        const levelText = up ? `Lv.${rank(from)} → ${rank(to)}` : 'Lv.' + rank(to)
        return `<article class="ft-promotion${up ? ' ft-level-up' : ''}" style="--h:${tint(id)}">
            ${mini(id)}
            <div>
              <strong>${by(id).name}<span>${levelText}</span></strong>
              <small class="ft-xp"><span>经验 +${to - from}</span><span>${to%100} / 100</span></small>
              <div class="ft-gauge" style="--prev:${from%100}%;--now:${to%100}%" role="progressbar"
                aria-label="${by(id).name}升到${rank(to)+1}级的进度" aria-valuenow="${to%100}" aria-valuemax="100"><i></i></div>
              <small class="ft-growth-bond">${icon('heart',14)}好感 ${affinity} <b>+${bond+bonus}</b></small>
            </div>
            ${learned ? '<em>「' + learned + '」初胜含额外好感 +' + bonus + '</em>' : ''}
            ${offer&&ctx.homeward?btn('homeward-'+scene,icon('heart',14)+' 归航邀约'+(scenes.length>1?' ×'+scenes.length:'')+' '+icon('next',14),'hw-enter',
              'aria-label="与'+by(id).name+'赴归航邀约 '+offer.title+'"'):''}
          </article>`
      })
      return '<section class="ft-growth" aria-label="' + (first ? '首次通关' : '复战') + '成长">' + cards.join('') + '</section>'
    }
    function verdict(sound = true) {
      director.attach()
      arena.suspend()
      if(view.light)return watch.show()
      const end = view.phase === 'done',
        won = view.roundWinner === 'player'
      if (end && puzzle) return puzzleEnd(sound)
      const title = end ? (won ? '远征胜利' : '惜败而归') : won ? '拿下一局' : '失去一局'
      const duel = stage.tier && end ? mirror.result() : null
      page = end ? (branch?'replayed':'result') : 'round'
      const exercise=branch&&end?rewind.summary(published.view,view,decisionPoint):null
      const heading = exercise ? exercise.phrase : duel ? duel.heading : stage.master && end && won ? '传奇凯旋' : stage.id === C.stages.length && end && won ? '星港重明' : title
      const lead = view.reason.includes('让局') ? view.reason : view.reason==='生命归零'
        ? (won?'敌方归零':'我方归零') : (won?'我方领先':'敌方领先')
      const reason = tiedScore(view) || `${escape(lead)}　生命 ${view.player.hp} 比 ${view.enemy.hp}`
      const summary = `<div class="ft-tally"><span>我方<b>${view.player.wins}</b></span>${glyph('compass', 26)}<span><b>${view.enemy.wins}</b>敌方</span></div>
        <p>第 ${view.round} 局 · ${reason}</p>`
      let body, controls
      if (!end) {
        const draw = Math.min(3, 6 - view.hand.length, view.player.remaining)
        body = `<div class="ft-reserve">${view.hand.map((c) => el(c.element, c.name)).join('')}</div>
          <p>保留 ${view.hand.length} 张，下局补 ${draw} 张。生命回满，蓄势清零。</p>
          ${hasStars()?`<p class="ft-keep-stars">✦ 星能保留　我方 ${view.player.energy}/3　敌方 ${view.enemy.energy}/3</p>`:''}`
        if (puzzle && draw)
          body +=
            '<p>下一局抽到　' +
            P.top(puzzle, draw)
              .map((c) => c.name)
              .join(' · ') +
            '</p>'
        controls =
          (branch?rewind.exit()+rewind.undo():puzzle
            ? btn('atlas', '返回选题', 'ft-action') + btn('undo', '撤回', 'ft-action')
            : round('pause', 'pause', '暂停战斗')) + btn('next', '下一局 ' + icon('next', 19), 'ft-action ft-gold')
      } else if (exercise) {
        body=exercise.body
        controls=exercise.controls
      } else if (duel) {
        body = (!won&&turningPoint()) || duel.body
        controls = duel.controls
      } else if (won) {
        const { first, tickets, unlocked, bonus } = result
        const next = !stage.master && stage.id < C.stages.length
        const lines = [tickets ? pledge(tickets) : '', ...[].concat(bonus).filter(Boolean).map(escape)].filter(
          Boolean,
        )
        const kits = unlocked
          .map((id) =>
            btn(
              'deck-' + id,
              icon('cards', 20) +
                (id === p.deck ? ' 已启用' : ' 解锁') +
                '「' +
                deckBy(id).name +
                '」牌组 ' +
                icon('next', 16),
              'ft-unlock',
            ),
          )
          .join('')
        const post = result.dispatch ? btn('readpost',icon('mail',18) + ' 拆开战地来信 ' + icon('next',14),'ft-unlock') : ''
        const studio = first && stage.id===C.weave.unlock ? btn('compose-'+p.deck,icon('cards',19)+' 自组战术 '+icon('next',14),'ft-unlock') : ''
        const open = stage.boss && (first || stage.master) ? btn('legend-'+stage.id,
          glyph('crown',19)+(result.trophy?' 新牌框 · '+trophies.describe(stage.id).title:first?' 解锁传奇 · '+C.masterStage(stage.id).title:' 查看传奇牌框')+icon('next',14),'ft-unlock lt-reward'):''
        body = `${first && stage.ending ? '<p class="ft-ending">' + stage.ending + '</p>' : ''}
            <div class="ft-awards">${lines.map((t) => '<b>' + t + '</b>').join('')}${kits}${studio}${post}${open}
            ${first&&stage.id===C.league.unlock?btn('duelhall',icon('cards',18)+' 解锁星港牌会 '+icon('next',14),'ft-unlock'):''}
            ${first&&stage.id===5?btn('ensemble',icon('heart',18)+' 前往双人合奏 '+icon('next',14),'ft-unlock'):''}
            ${first&&stage.id===C.relay.unlock?btn('watchhall',icon('star',18)+' 解锁三更巡夜 '+icon('next',14),'ft-unlock'):''}</div>
            ${showGrowth(result)}`
        controls =
          btn('return', '战役地图', 'ft-action') +
          (st.pool.tickets ? btn('summon', '去召唤', 'ft-action') : '') +
          btn(next ? 'advance' : 'retry', next ? '下一关 ' + icon('next', 18) : '再次挑战', 'ft-action ft-gold')
      } else {
        const fix=turningPoint()
        body = (fix||`<div class="ft-advice">${stage.tip}</div>`) +
          (!fix||debrief ? D?.entry(debrief)||'' : '')
        if(stage.id>1||owned.length>2)body+=btn('counsel',icon('team',18)+' 配队推演 '+icon('next',16),'cc-suggest')
        controls = btn('map', '调整阵容', 'ft-action') + btn('retry', '再战一次', 'ft-action ft-gold')
      }
      area.scrollTop = 0
      area.className = 'ft-view ft-verdict' + (won ? ' ft-victory' : '') + (won && end ? ' ft-earned' : '')
      const logEntry=btn('log',icon('rewind',16)+(branch?' 练习战报':' 回看战报'),'ft-review')
      const reviewEntry=end&&!branch&&ctx.review?btn('showcase',icon('back',16)+' 返回试演','ft-review'):''
      const fork=end&&!branch&&!duel&&C.backplay.list().length
      area.innerHTML = `<div class="ft-result">
        <div class="ft-laurel">${won ? halo + glyph('crown', 60) : foe(stage, true)}</div>
        <small>${branch?'同局再试':stage.tier?(tableName(stage.tier))+' · '+stage.title:puzzle ? '残局 ' + number(puzzle.board.id) : stage.master?'传奇 · '+stage.title:idLabel(stage.id)}　${stage.name}${won && end && !branch ? duel?(duel.first?' · 首胜':' · 再胜'):(result.first || result.trophy ? ' · 首通' : ' · 复战') : ''}</small><h1 class="ft-finale">${heading}</h1>
        ${summary}${seal}${branch?'':compass.receipt()}${body}
        <div class="ft-choices">${controls}</div>
        ${fork?rewind.footer(logEntry,!!ctx.review):logEntry+reviewEntry}
      </div>`
      if (sound) sfx(won ? 'win' : 'hit')
    }
    function impact({ clash: event, from }, timing) {
      if (reduced()) return timing.end()
      const fx = q('effects'),
        a = event.player,
        e = event.enemy
      const out = event.preview
      const speed = fast ? 0.5 : 1
      const beast = q('beast').getBoundingClientRect()
      const x = beast.left + beast.width / 2,
        y = beast.top + beast.height * 0.46
      area.classList.add('ft-clashing')
      area.style.setProperty('--beat', speed + 's')
      const used = q('hand').querySelector('[aria-pressed="true"]')
      used?.classList.add('ft-cast')
      const outcome = (c, s, damage, cls) => {
        const parts = [
          s.blocked ? '格挡 ' + s.blocked : '',
          s.heal ? '治疗 +' + s.heal : '',
          s.reflected ? '反伤 ' + s.reflected : '',
        ].filter(Boolean)
        return `<div class="ft-points ${cls}"><b>${s.spent?(s.power===1?'受克 · ':'✦ '):''}${c.name}</b><strong>${damage ? '−' + damage : '抵挡'}</strong>
          ${parts.length ? '<small>' + parts.join(' · ') + '</small>' : ''}</div>`
      }
      const stop = arena.clash(event, fast, timing)
      const weapon = !stop && a.hero && !fast && window.weaponFx
      const classic = stop ? '' : `<div class="ft-pulse" style="--el:${tones[a.element]}">${weapon ? '' : spell(a.element)}</div>
        <div class="ft-counter" style="--el:${tones[e.element]}">${spell(e.element)}</div>`
      fx.innerHTML = classic + outcome(a, out.player, out.enemy.damage, 'ft-ours') +
        outcome(e, out.enemy, out.player.damage, 'ft-theirs')
      q('readout').innerHTML =
        `<div class="ft-guide"><b>${a.hero ? by(a.hero).name : cardOrigin(a)} · ${a.name}　${icon('blade', 20)}　${e.name}</b>
        <small>${out.player.tags.join(' · ') || a.desc}</small></div>`
      const lead=a.pair&&C.duets.crew(a.pair).find(id=>C.heroes[id].element===from.player.last)
      if(!fast && (lead||a.kind==='绝技')){
        q('flourish').innerHTML=window.StarRuntime.flourish(a,lead,{
          name:n=>by(n).name,tint,asset:ctx.asset,
          picture:n=>n<=3&&ctx.cutin?ctx.cutin(n):`<img src="${img(n)}" alt="">`
        })
      }
      sfx(lead?'duet'+(a.pair*10+lead):'magic')
      if (weapon) weapon(a.hero, x, y)
      const tick = !stop && setTimeout(timing.strike, 350 * speed)
      // A hidden tab can suspend the engine's clock. The watchdog only
      // releases the presentation lock, never re-submits a command.
      const done = setTimeout(timing.end, (stop ? 3000 : 1010) * speed)
      return () => {
        if (tick) clearTimeout(tick)
        clearTimeout(done)
        stop?.()
      }
    }
    const arena = window.StarRuntime.theatre(ctx.asset)
    let checkpoint
    function recover(error) {
      console.error('战斗未能完成结算', error)
      unmount()
      if (ctx.recover) ctx.recover(checkpoint)
      else ctx.home()
    }
    const director = window.StarRuntime.director({
      read: () => view,
      dispatch(request) {
        if(branch){
          const next=branch.issue(request)
          if(next.length)view=branch.view()
          return next
        }
        if (ctx.recover) checkpoint = JSON.stringify(st)
        const events = puzzle ? P.act(puzzle, request) : stage.tier ? mirror.issue(request) : view.light ? watch.issue(request) : C.backplay.play(p.battle, request)
        // A review only sees the old public table and a resolved exchange.
        // Do not include either draw pile or make a second move in a live match.
        if (!puzzle && !view.light && !stage.tier && events.length && !debrief) debrief = D?.find(view, events, p.cleared)
        if (events.length) view = C.view(active())
        return events
      },
      commit() {
        close()
        if(branch)return
        if (stage.tier) mirror.record()
        else if (view.light) watch.record()
        else if (view.phase === 'done') settle()
        if (!puzzle) save()
        checkpoint = null
      },
      error: recover,
      animate: impact,
      strike({ from,clash }) {
        const card=clash?.player
        if(!card?.pair || !C.duets.effect(card.pair,from.player.last)){
          const who=card?.hero || card?.owner
          sfx(who?'weapon'+who:'hit')
        }
        q('score').innerHTML = score(null, from)
      },
      resume({ request, events }) {
        area.classList.remove('ft-clashing')
        if (view.phase !== 'play') return verdict()
        const swap = events.find((e) => e.type === 'swap' && e.side === 'player')
        if (swap) {
          battle(request.index)
          return toast(swap.text)
        }
        battle()
        const enemySwap = events.find((e) => e.type === 'swap' && e.side === 'enemy')
        if (enemySwap) toast(enemySwap.text)
      },
    })
    function passDialog() {
      const { player, enemy, intent } = view
      const refill = C.drawCount(player.handSize, player.remaining)
      const hasEnergy = player.energy !== undefined
      const last = !!enemy.wins
      const carry = last
        ? `<p class="ft-pass-alert">敌方已赢一局。现在让局，${puzzle ? '本题挑战' : '本场战斗'}将会落败。</p>`
        : `<p>敌方赢下本局。双方保留手牌${hasEnergy ? '和星能' : ''}，生命重置，蓄势清空。</p>
          <div class="ft-pass-preview">
            <div><span>下局手牌</span><b>${player.handSize} → ${player.handSize + refill} 张</b>
              <small>${refill ? '补 ' + refill + ' 张' : '手牌已满'}${refill<3 && player.remaining>=3?' · 少摸 ' + (3-refill) + ' 张':''}</small></div>
            <div><span>敌方留牌</span><b>${el(intent.element, '', 16)}${escape(intent.name)}</b><small>${basic(intent)}</small></div>
          </div>
          ${hasEnergy ? `<p class="ft-pass-power">带入下一局的星能　我方 ${player.energy}　敌方 ${enemy.energy}</p>` : ''}`
      pop(last ? '让局并结束战斗？' : '让出本局？', carry +
        `<div class="ft-choices">${btn('yield', last ? '确认落败' : '确认让局', 'ft-action')}${btn('close', '继续战斗', 'ft-action ft-gold')}</div>`)
    }
    function act(type, index = selected) {
      ctx.clearToast?.()
      if (branch||active()) director.issue(type === 'play' && boost ? {type,index,boost:true} : {type,index})
    }
    function markAction(action) {
      const control=area.querySelector('[data-ft="'+action.type+'"]')
      if(!control)return
      control.classList.add('ft-nudge')
      if(action.type==='swap'||action.type==='pass'){
        control.setAttribute('aria-label',action.type==='swap'?'建议换牌，换下'+view.hand[action.index].name:'建议让局，保留手牌')
        control.focus({preventScroll:true})
      }
    }
    function probe() {
      if(stage.tier&&stage.tier!=='spar')return mirror.details()
      if (puzzle) return puzzleHint()
      const hint = branch?branch.hint():C.hint(active())
      if (!hint) return
      // The advisor's short recommendation only names one bonus. A played
      // card may combine charge, affinity and an elemental chain at once.
      selectCard(hint.index, hint.type === 'play' && !hint.trade && !hint.closing && !full('player') ? '' : hint.text, !!hint.boost)
      markAction(hint)
    }
    function leave(fn) {
      close()
      save()
      fn()
    }
    // The watch owns short matches, rewards and routing. It borrows the
    // campaign director exactly while a live card exchange is on screen.
    const watch = window.StarRuntime.watches({
      state:st,levels:level,book:C.watchbook,relay:C.relay,asset:ctx.asset,icon,button:btn,
      mark:glyph,foe,portrait:mini,deck:deckTitle,label:idLabel,list:cardList,name:id=>by(id).name,
      save,pop,error:toast,sound:sfx,map:()=>map(),
      play(b) {
        close()
        view=C.view(b)
        backdrop(view.stage)
        ctx.scene?.({battle:true,boss:!!stage.boss,chapter})
        battle()
      },
      report(b) {
        pastWatch=b
        report()
      },
      open(key,markup) {
        leaveTable()
        pastWatch=null
        page=key
        backdrop(stageBy(1))
        ctx.scene?.({battle:false,chapter})
        const hall=key==='watchhall'
        area.scrollTop=0
        area.className='ft-view sw-view '+key
        area.innerHTML=`<header class="ft-head">
          <div>${hall?(ctx.launch==='patrol'&&toReview())||round('watchmap','back','返回远征地图'):round('watchhall','back','返回灯藏')}<h2>三更巡夜</h2></div>
          <div>${btn('watchrules',icon('book',18)+'<span>玩法</span>','ft-manual','aria-label="巡夜玩法"')}
          <span class="ft-sound">${audioBtn()}</span></div>
        </header>${markup}`
      },
    })
    const mirror = window.StarRuntime.duels({
      state:st,book:C.league,game:C,icon,button:btn,name:id=>by(id).name,element:el,mark:glyph,img,asset:ctx.asset,
      portrait:mini,deck:deckTitle,focus:face.focus,list:cardList,stats:basic,engraving,emblem,colors:tones,
      save,pop,pledge,error:toast,sound:sfx,matchups,stars:energyManual,map:()=>map(),
      play(b) {
        close()
        ctx.clearToast?.()
        pastWatch=null
        view=C.view(b)
        backdrop(view.stage)
        ctx.scene?.({battle:true,chapter})
        if(view.phase==='play')battle()
        else verdict(false)
      },
      report(b) {
        pastWatch=b
        report()
      },
      open(markup,replay,choosing=false,focus) {
        leaveTable()
        pastWatch=null
        const key=choosing?'auction':'duels'
        const scroll=page===key?area.scrollTop:0
        const keyboard=document.activeElement?.matches?.(':focus-visible')
        page=key
        backdrop(stageBy(1))
        ctx.scene?.({battle:false,chapter})
        area.className='ft-view ml-view'+(choosing?' au-view':'')
        if(choosing){
          area.style.setProperty('--cloth','url("'+ctx.asset('table.webp')+'")')
          area.style.setProperty('--vertical','url("'+ctx.asset('table-tall.webp')+'")')
        }
        area.innerHTML=`<header class="ft-head">
          <div>${choosing?(ctx.launch==='draft'&&toReview())||round('duelhall','back','返回星港牌会'):round('duelmap','back','返回远征地图')}<h2>${choosing?'争牌桌':'星港牌会'}</h2></div>
          <div>${replay?btn('duellog',icon('rewind',18)+'<span>上场战报</span>','ft-manual','aria-label="上场战报"'):''}
          ${!choosing&&p.cleared>=C.harbor.routes[0].gate?btn('qhome','<img src="'+ctx.asset('twin-star.webp')+'" alt=""><span>'+(st.harbor?.active?'继续守港':'双灯守港')+'</span>','qt-entry','aria-label="'+(st.harbor?.active?'继续双灯守港':'双灯守港')+'"'):''}
          ${choosing?btn('auctionhistory',icon('rewind',18)+'<span>争牌记录</span>','ft-manual','aria-label="争牌记录"'):''}
          ${btn('duelrules',icon('book',18)+'<span>玩法</span>','ft-manual','aria-label="牌会玩法"')}
          <span class="ft-sound">${audioBtn()}</span></div></header>${markup}`
        area.scrollTop=scroll
        if(choosing&&focus&&keyboard)area.querySelector('[data-ft="'+focus+'"]')?.focus?.({preventScroll:true})
      },
    })
    const harbor = window.StarRuntime.quay({
      state:st,harbor:C.harbor,name:n=>by(n).name,asset:ctx.asset,img,colors:tones,icon,button:btn,
      stats:basic,equipment:deckTitle,sound:sfx,toast,save,pop,list:cardList,matchups,reduced,
      strong:C.strong,link:C.link,
      hall:()=>mirror.hall(),supplies:()=>leave(ctx.summon),
      manage(){
        mirror.map()
        if(!p.battle)commands.roster()
        else toast('先结束远征战斗，再调整编队')
      },
      open(html,sub,scene,logged,focus) {
        leaveTable()
        pastWatch=null
        const same=page==='quay'&&area.className.includes('qt-'+scene)
        const scroll=same?area.scrollTop:0
        const keyboard=document.activeElement?.matches?.(':focus-visible')
        if(!same){
          backdrop(stageBy(6))
          ctx.scene?.({battle:scene==='raid',chapter})
        }
        page='quay'
        area.className='ft-view qt-view qt-'+scene
        area.innerHTML=`<header class="ft-head"><div>
          ${(scene!=='raid'&&['lesson','harbor'].includes(ctx.launch)&&toReview())||round('qback','back',scene==='dock'?'返回星港牌会':scene==='result'?'离开结算':'返回航线')}
          <h2>双灯守港${sub?'<small>　'+sub+'</small>':''}</h2></div>
          <div>${logged?btn('qlog',icon('rewind',17)+'<span>航迹</span>','ft-manual','aria-label="查看航迹"'):''}
          ${btn('qhelp',icon('book',17)+'<span>规则</span>','ft-manual','aria-label="守港规则"')}
          <span class="ft-sound">${audioBtn()}</span></div></header>${html}`
        area.scrollTop=scroll
        if(focus&&keyboard)area.querySelector('[data-ft="'+focus+'"]')?.focus?.({preventScroll:true})
      },
    })
    const commands = {
      rp:replayAction,
      spar,
      kits:kits.open,kit:kits.action,
      ...harbor.commands,
      ...mirror.commands,
      ...watch.commands,
      showcase:()=>{if(ctx.review)leave(ctx.review)},
      homeward:(code)=>{
        if(ctx.homeward&&C.homeward.list(st).some(v=>v.code===+code))leave(()=>ctx.homeward(+code,stage.id))
      },
      home: () => leave(ctx.home),
      ensemble: () => leave(()=>ctx.concert(C.duets.team(p.team),stage.id)),
      summon: () => leave(ctx.summon),
      readpost() {
        if (page === 'result' && result?.dispatch && ctx.letters) leave(() => ctx.letters(result.stageId))
      },
      close,
      rules,
      seals:compass.show,
      postcards(){
        if((page==='map'||page==='result')&&ctx.postcards)leave(()=>ctx.postcards(stage.chapter,stage.id))
      },
      compare:()=>comparePanel(),
      stock,
      cback:()=>comparePanel('back'),
      cpick:n=>comparePanel('pick',+n),
      cmode:n=>comparePanel('strength',+n),
      cpin:()=>comparePanel('pin'),
      cuse:()=>comparePanel('use'),
      energy: energyBook,
      flipboost(){
        if(page !== 'play' || !full('player') || selected<0)return
        close()
        selectCard(selected,'',!boost)
        area.querySelector('[data-ft="boost"]')?.focus?.({ preventScroll:true })
      },
      boost() {
        if (page !== 'play' || !full('player')) return
        boost = !boost
        advice = ''
        sfx('tap')
        preview()
        area.querySelector('[data-ft="boost"]')?.focus?.({ preventScroll:true })
      },
      pause,
      brief,
      bestiary,
      lineupguide: lineupGuide,
      counsel,
      pinhero: coachPreview,
      pickkit() {
        if(!consultation)return
        consultation.expanded=!consultation.expanded
        coachPreview()
      },
      specify(id) {
        const t=consultation
        if(!t?.expanded||!Number.isInteger(+id)||+id>t.choice.kits.length||+id<0)return
        t.pin=+id-1
        t.expanded=false
        coachPreview()
      },
      adopt: () => changeKit(),
      restorekit: () => changeKit(true),
      fightnow() {
        if(consultation?.applied && consultation.stage===stage && dialog.open) start(stage.master?stage.id:0)
      },
      pile,
      detail,
      intent: inspectIntent,
      start: () => start(),
      legend,
      legends: () => legend(),
      mscout,
      mteam(id) {
        if (!p.battle && +id===featuredMaster && +id<=p.cleared && C.masterStage(+id)) map(+id)
      },
      master(id) {
        if (!p.battle && +id===featuredMaster && +id<=p.cleared && C.masterStage(+id)) start(+id)
      },
      trim(id) {
        if (!featuredMaster || (+id && +id!==featuredMaster) || !C.wearTrim(p,+id))return
        save()
        sfx('magic')
        legend(featuredMaster)
      },
      hint: probe,
      whisper:()=>ask(),
      another:()=>ask('next'),
      guess:n=>ask('choose',+n),
      keepcard:n=>ask('keep',+n),
      debrief() {
        if (page === 'result' && !puzzle && view.winner === 'enemy' && debrief)
          pop('单拍复盘', D.panel(debrief, p.cleared, solved), 'debrief')
      },
      drill(id) {
        if (page !== 'result' || puzzle || view.winner !== 'enemy' || debrief?.lesson !== +id) return
        if (P.boards[+id-1]?.unlock <= p.cleared) {
          atlas()
          challenge(id)
        }
      },
      atlas,
      leaveatlas: leaveAtlas,
      puzzle: challenge,
      undo: () => undo(),
      correct: () => undo(true),
      reveal,
      pmanual: puzzleBook,
      example: showSolution,
      audio: () => {
        ctx.audio()
        q('sound').innerHTML = audioBtn()
      },
      speed: () => {
        fast = !fast
        q('speed').textContent = fast ? '×2' : '×1'
      },
      node: (id) => map(+id),
      chapter: (id) => map(Math.max(5 * (id - 1) + 1, Math.min(5 * id, frontier()))),
      roster: () => {
        slot = 0
        lineup()
      },
      team: (i) => {
        slot = +i
        lineup(owned.includes(chosen) && !p.team.includes(chosen) ? chosen : p.team[slot])
      },
      hero: (id) => {
        if (p.team.includes(+id)) slot = p.team.indexOf(+id)
        lineup(+id)
      },
      recruit: () => {
        if (!owned.includes(chosen) || p.team.includes(chosen) || p.battle) return
        const returned = p.reserve === chosen, shared=p.duet
        if (!C.recruit(st,slot,chosen)) return
        save()
        map(stage.id)
        sfx('magic')
        toast('已换上' + by(chosen).name + (shared?'，已撤下合奏牌':returned ? '，援护位已恢复原牌' : ''))
      },
      decks: () => decks(),
      deck: (id) => decks(id),
      compose: (id) => compose(id),
      mastermix: () => compose(p.deck,featuredMaster),
      mix: mixPreview,
      backmix: () => mixMaster ? legend(mixMaster) : decks(workbench?.deck()),
      wearmix: () => {
        const mix=workbench?.snapshot()
        if(mix)applyDeck(workbench.deck(),mix,mixMaster)
      },
      plain: () => applyDeck(p.deck),
      relics: openRelics,
      reserves() { aidFrom='deck'; aidDetails() },
      lend(id) { aidFrom='party'; aidDetails(+id) },
      aid: id => aidDetails(+id),
      backaid: backAid,
      wearaid: wearAid,
      aidtrain() {
        if (!p.battle && C.reserveCard(selectedAid) && ctx.train) leave(() => ctx.train(selectedAid))
      },
      relic: (id) => relicDetails(+id),
      backrelic: backRelic,
      wearrelic: wearRelic,
      special: (id) => {
        returnHero = 0
        special(+id)
      },
      adjust: (id) => {
        returnHero = +id
        special(+id)
      },
      techhero: (id) => special(+id),
      unlockecho:()=>leave(()=>ctx.privateNote(techHero,stage.id)),
      choice: (key) => special(techHero, key),
      weartech: wearTech,
      backtech: backTech,
      equip: () => applyDeck(chosen),
      log: report,
      beat: (i) => inspectBeat(+i),
      turning: () => {
        const hint=focusBeat()
        if(hint)inspectBeat(hint.position,hint)
      },
      try: tryMove,
      retreat: () =>
        pop(
          '放弃此战？',
          `<p>将清除当前战局，返回远征地图。已通过的关卡与奖励都会保留。</p>
        <div class="ft-choices">${btn('quit', '确认放弃', 'ft-action') + btn('close', '继续战斗', 'ft-action ft-gold')}</div>`,
        ),
      quit: () => {
        C.quit(p)
        save()
        map(stage.id)
      },
      card: (i) => selectCard(+i),
      play: () => {
        if (selected >= 0) act('play')
      },
      swap: () => {
        if (selected < 0) return toast('先选一张想换下的牌')
        act('swap')
      },
      pass: passDialog,
      yield: () => act('pass'),
      next: () => act('next'),
      map: () => map(stage.id),
      return: () => map(page==='result'?stage.id:undefined),
      retry: () => start(stage.master ? stage.id : 0),
      advance: () => map(stage.id + 1),
    }
    function click(e) {
      if (!live || director.busy() || harbor.busy() || drag) return
      if (e.target === dialog) return close()
      const b = e.target.closest('[data-ft]')
      if (!b || b.disabled) return
      const [action, arg] = b.dataset.ft.split('-')
      commands[action]?.(arg)
    }
    function grab(e) {
      if (!live || director.busy() || drag || page !== 'play' || e.button !== 0 || e.isPrimary === false || dialog.open) return
      const card = e.target.closest('[data-ft^="card-"]')
      if (!card) return
      const { height } = card.getBoundingClientRect()
      // Switching apps or losing touch before capture should not lock the table.
      try { card.setPointerCapture(e.pointerId) } catch { return }
      drag = {
        el: card,
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        range: Math.max(58, Math.min(112, height * 0.72)),
      }
    }
    function move(e) {
      if (!drag || drag.id !== e.pointerId) return
      const dx = e.clientX - drag.x,
        dy = e.clientY - drag.y
      if (!drag.moving) {
        if (dy > -12 || Math.abs(dx) > -dy * 1.7) return
        drag.moving = true
        selectCard(Number(drag.el.dataset.ft.split('-')[1]))
        drag.el.classList.add('ft-drag')
        area.classList.add('ft-moving')
      }
      drag.ready = dy <= -drag.range && Math.abs(dx) <= -dy * 1.7
      area.classList.toggle('ft-armed', drag.ready)
      drag.el.style.setProperty('--dx', dx + 'px')
      drag.el.style.setProperty('--dy', dy + 'px')
    }
    function release(e) {
      if (!drag || drag.id !== e.pointerId) return
      if (e.type === 'pointerup' && drag.moving) move(e)
      const { el, ready } = drag
      drag = null
      el.classList.remove('ft-drag')
      area.classList.remove('ft-moving', 'ft-armed')
      if (ready && e.type === 'pointerup') act('play')
    }
    function key(e) {
      if (
        !live ||
        director.busy() ||
        drag ||
        e.repeat ||
        e.isComposing ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey
      )
        return
      if (dialog.open) {
        const modal = dialog.className || ''
        if (modal.includes('ft-whisper') && quiz?.board === view) {
          if (e.key === '1' || e.key === '2') {
            e.preventDefault()
            const idx = +e.key - 1
            return quiz.answer === undefined ? commands.guess(idx) : commands.keepcard(idx)
          }
          if (/^[Nn]$/.test(e.key)) {
            e.preventDefault()
            return commands.another()
          }
        } else if (modal.includes('ft-compare') && compared?.isCurrent(view)) {
          if (/^[1-6]$/.test(e.key)) {
            e.preventDefault()
            return commands.cpick(+e.key - 1)
          }
          if (e.key === 'Enter' && !e.target?.closest?.('button:focus-visible')) {
            e.preventDefault()
            return commands.cuse()
          }
        }
        return
      }
      if (document.querySelector('dialog[open]')) return
      if(page==='quay')return harbor.key(e)
      if(page==='auction')return mirror.key(e)
      if (e.key === 'Escape') {
        e.preventDefault()
        if (branch) return replayAction('menu')
        if (puzzle) return atlas()
        if (page === 'atlas') return leaveAtlas()
        if (page === 'map') return commands.home()
        if (page === 'duels') return mirror.map()
        if (page === 'auction') return mirror.hall()
        if (page === 'watchhall') return watch.map()
        if (page === 'watchroute' || page === 'watchafter') return watch.hall()
        if (page === 'result') return stage.tier?mirror.hall():map(stage.id)
        return pause()
      }
      if (e.key === 'z' || e.key === 'Z' || e.key === 'Backspace') {
        if (puzzle && puzzle.path) {
          e.preventDefault()
          return undo()
        }
        if (branch?.canUndo()) {
          e.preventDefault()
          return replayAction('undo')
        }
      }
      if ((page === 'play' || page === 'round') && /^[Xx]$/.test(e.key)) {
        e.preventDefault()
        return commands.speed()
      }
      if (page === 'atlas' && P) {
        if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
          const openCh = P.themes.map((_, i) => i + 1).filter((c) => p.cleared >= (c - 1) * 5)
          if (openCh.length > 1) {
            e.preventDefault()
            const cur = Math.max(0, openCh.indexOf(atlasChapter))
            const nextCh = openCh[(cur + (e.key === 'ArrowRight' ? 1 : openCh.length - 1)) % openCh.length]
            return atlas(nextCh)
          }
        }
        if (/^[1-3]$/.test(e.key)) {
          const tile = P.boards.filter((b) => b.chapter === atlasChapter)[+e.key - 1]
          if (tile && tile.unlock <= p.cleared) {
            e.preventDefault()
            return challenge(tile.id)
          }
        }
      }
      if (page === 'watchroute' && (e.key === '1' || e.key === '2')) {
        e.preventDefault()
        return commands.watchpick(String(+e.key - 1))
      }
      if (canAsk() && /^[Qq]$/.test(e.key)){
        e.preventDefault()
        return ask()
      }
      if (page==='play' && /^[Hh]$/.test(e.key)){
        e.preventDefault()
        return commands.hint()
      }
      if (page==='play' && /^[Cc]$/.test(e.key)){
        e.preventDefault()
        return comparePanel()
      }
      if (page==='play' && /^[Ss]$/.test(e.key) && view.canSwap){
        e.preventDefault()
        return commands.swap()
      }
      if (page==='play' && /^[Pp]$/.test(e.key) && !view.light && view.canPass){
        e.preventDefault()
        return commands.pass()
      }
      if (page === 'play' && /^[Bb]$/.test(e.key) && full('player')) {
        e.preventDefault()
        commands.boost()
        if (selected >= 0) area.querySelector('[data-ft="play"]')?.focus?.({ preventScroll:true })
        return
      }
      if (page === 'play' && /^[1-6]$/.test(e.key)) {
        e.preventDefault()
        if (!view.hand[+e.key - 1]) return
        selectCard(+e.key - 1)
        area.querySelector('[data-ft="play"]')?.focus?.({ preventScroll: true })
      }
      if (e.key === 'Enter' && !e.target?.closest?.('button:focus-visible')) {
        if (page === 'round') { e.preventDefault(); act('next') }
        else if (page === 'play') { e.preventDefault(); commands.play() }
        else if (page === 'watchhall') { e.preventDefault(); commands.watchbegin() }
        else if (page === 'watchafter') { e.preventDefault(); st.patrol?.active ? commands.watchadvance() : commands.watchhall() }
      }
    }
    const events = {
      click,
      pointerdown: grab,
      pointermove: move,
      pointerup: release,
      pointercancel: release,
      lostpointercapture: release,
    }
    for (const [name, listener] of Object.entries(events)) root.addEventListener(name, listener)
    document.addEventListener('keydown', key)
    if (p.battle) {
      view = C.view(p.battle)
      backdrop(view.stage)
      ctx.scene?.({ battle: true, boss: !!stage.boss, chapter })
      if (view.phase === 'done') {
        try {
          if (ctx.recover) checkpoint = JSON.stringify(st)
          settle()
          save()
          checkpoint = null
        } catch (error) {
          recover(error)
          return unmount
        }
      }
      if (view.phase === 'play') battle()
      else verdict()
      if(ctx.review&&ctx.launch==='rewrite'&&page==='result')replayAction('menu')
      if (candidate) {
        if (view.team.includes(candidate)) {
          toast(by(candidate).name + '已在本场队伍中')
          candidate = 0
        } else toast('本场阵容已锁定，返回远征地图后可换上' + by(candidate).name)
      }
    } else map(ctx.origin||undefined)
    if(ctx.launch&&page==='map'){
      if(ctx.launch==='lesson'||ctx.launch==='harbor'){
        harbor.commands.qhome()
        if(ctx.launch==='lesson')harbor.commands.qschool()
      }else if(ctx.launch==='draft'){
        mirror.hall()
        mirror.commands.duelgo()
      }else if(ctx.launch==='patrol')watch.hall()
    }
    if(ctx.technique&&page==='map')special(ctx.technique,'echo')
    if (ctx.atlas && (page === 'map' || page === 'play' || page === 'round')) atlas()
    return unmount
    function unmount() {
      if (!live) return
      ctx.clearToast?.()
      live = false
      clearReplay()
      releaseBook()
      for (const [name, listener] of Object.entries(events)) root.removeEventListener(name, listener)
      document.removeEventListener('keydown', key)
      director.dispose()
      harbor.cancel()
      arena.dispose()
      close()
      root.replaceChildren()
    }
  }
  window.Frontier = { mount }
})()
