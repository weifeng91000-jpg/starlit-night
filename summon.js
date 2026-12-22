// The playable pool and the disposable test pool use the exact same roll function.
;(() => {
  'use strict'
  const ranks = ['UR', 'SSR', 'SR']
  const members = { UR: [4], SSR: [1, 2, 3], SR: [5, 6, 7, 8] }
  const defaults = () => ({ UR: 5, SSR: 30, SR: 65 })
  function initial() {
    return { tickets: 1, owned: [1, 2], copies: {}, draws: 0, rates: defaults(), srStreak: 0, noUR: 0, history: [] }
  }
  const fixed = (x) => +x.toFixed(6)
  function validate(r) {
    return globalThis.StarportRules?.('summon.validate', { rates:r }) ?? validRates(r)
  }
  function validRates(r) {
    return (
      !!r &&
      ranks.every(
        (k) =>
          Number.isFinite(r[k]) && r[k] >= 0 && r[k] <= 100 && Math.abs(r[k] * 100 - Math.round(r[k] * 100)) < 1e-7,
      ) &&
      Math.abs(r.UR + r.SSR + r.SR - 100) < 1e-7
    )
  }
  function distribution({ owned, draws, rates, srStreak, noUR }) {
    const pool = { owned, draws, rates, srStreak, noUR }
    return globalThis.StarportRules?.('summon.odds', pool) ?? localDistribution(pool)
  }
  function localDistribution(s) {
    let rates = validRates(s.rates) ? s.rates : defaults()
    if (s.noUR >= 19) rates = { UR: 100, SSR: 0, SR: 0 }
    else if (s.srStreak >= 9) rates = { UR: rates.UR, SSR: fixed(100 - rates.UR), SR: 0 }
    if (s.draws || s.owned.length === 8) return { ids: members, rates }
    const ids = {},
      filtered = {}
    for (const k of ranks) {
      ids[k] = members[k].filter((id) => !s.owned.includes(id))
      filtered[k] = ids[k].length ? rates[k] : 0
    }
    const total = filtered.UR + filtered.SSR + filtered.SR
    for (const k of ranks)
      filtered[k] = total ? (filtered[k] * 100) / total : (ids[k].length * 100) / (8 - s.owned.length)
    return { ids, rates: filtered }
  }
  function odds(s) {
    return { ...distribution(s).rates }
  }
  function draw(s, n, rng = Math.random) {
    if (!Number.isSafeInteger(n) || n < 1 || !(s.tickets >= n)) return []
    // A draw is an atomic transaction. Reuse the entropy on bridge failure,
    // and encode infinite trial credit as a single batch of temporary tickets.
    if (globalThis.StarportRules) {
      const trial = s.tickets === Infinity
      const pool = { ...s, tickets:trial ? n : s.tickets }
      const rolls = Array.from({ length:n*2 }, () => rng())
      const receipt = globalThis.StarportRules('summon.draw', { pool, rolls })
      if (receipt?.entries?.length === n && receipt.pool?.draws === s.draws + n) {
        Object.assign(s, receipt.pool)
        if (trial) s.tickets = Infinity
        return receipt.entries
      }
      let i = 0
      rng = () => rolls[i++]
    }
    const result = []
    for (let i = 0; i < n; i++) {
      const { ids, rates } = localDistribution(s)
      const r = rng() * 100
      // Never select a rank whose last eligible hero was already recruited in the campaign.
      const eligible = ranks.filter(k => rates[k] > 0 && ids[k].length)
      let cutoff = 0
      const rank = eligible.find(k => r < (cutoff += rates[k])) || eligible[eligible.length - 1]
      const group = ids[rank]
      const id = group[Math.floor(rng() * group.length)]
      const fresh = !s.owned.includes(id)
      if (fresh) s.owned.push(id)
      else s.copies[id] = (s.copies[id] || 0) + 1
      const pity = s.noUR >= 19 ? 'UR' : s.srStreak >= 9 ? 'SSR+' : ''
      s.tickets--
      s.draws++
      s.srStreak = rank === 'SR' ? s.srStreak + 1 : 0
      s.noUR = rank === 'UR' ? 0 : s.noUR + 1
      const entry = { id, rank, fresh, no: s.draws }
      if (pity) entry.pity = pity
      s.history.unshift(entry)
      if (s.history.length > 40) s.history.length = 40
      result.push(entry)
    }
    return result
  }
  const star =
    '<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M12 0C13 9 15 11 24 12 15 13 13 15 12 24 11 15 9 13 0 12 9 11 11 9 12 0Z"/></svg>'
  const fmt = (n) => +n.toFixed(4) + '%'
  function mount(el, ctx) {
    const { pool, asset, sfx, mission } = ctx
    const ticket = `<img class="hs-ticket" src="${asset('post.webp')}" alt="">`
    const people = Object.fromEntries(
      Object.values(ctx.people)
        .filter(Boolean)
        .map((p) => [p.id, p]),
    )
    const live = document.createElement('div')
    live.className = 'hs-pool'
    el.replaceChildren(live)
    const art = (id) => asset('asset' + id + '.webp')
    const seen = new Set()
    const back = '<i aria-hidden="true" class="hs-back"></i>'
    live.style.setProperty('--hs-scene', 'url("' + asset('port0.jpg') + '")')
    live.style.setProperty('--hs-back', 'url("' + asset('back.webp') + '")')
    ranks.forEach(rank => live.style.setProperty('--hs-edge-' + rank, 'url("' + asset('edge-' + rank.toLowerCase() + '.webp') + '")'))
    const scratch = () => ({ ...initial(), tickets: Infinity, rates: { ...pool.rates } })
    let test = null,
      result = [],
      focus = 4,
      selected = 0,
      phase = 'idle',
      stopRitual,
      disposed = false
    const current = () => test || pool
    const btn = (action, text, cls = '', other = '') =>
      '<button type="button" class="hs-act ' +
      cls +
      '" data-hs="' +
      action +
      '" ' +
      other +
      '>' +
      text +
      '</button>'
    const ring = '<div class="hs-ring" aria-hidden="true"><i></i><i></i><i></i><i></i></div>'
    const particles = Array.from(
      { length: 30 },
      (_, i) =>
        '<i style="left:' +
        ((i * 21.73) % 99) +
        '%;top:' +
        ((i * i * 13.31) % 98) +
        '%;animation-delay:-' +
        i * 0.3146 +
        's"></i>',
    ).join('')
    const seal = (r) => '<em class="hs-rank hs-' + r + '">' + r + '</em>'
    const label = (p) => p.full || p.name
    const trialNote = () =>
      test
        ? '<div class="hs-testtag">' +
          star +
          ' 试抽中 · ' +
          test.draws +
          ' 抽 · 不存档' +
          btn('switch', '退出试抽') +
          '</div>'
        : ''
    live.innerHTML =
      '<div class="hs-sky" aria-hidden="true">' +
      particles +
      '</div><div class="hs-view"></div><dialog class="hs-overlay"></dialog>'
    const view = live.querySelector('.hs-view'),
      dialog = live.querySelector('.hs-overlay')
    const picture = (i, cls, tag = '') => {
      const p = people[i]
      return (
        '<div class="hs-card hs-' +
        p.rank +
        ' ' +
        cls +
        '"><img src="' +
        art(i) +
        '" alt="' +
        label(p) +
        '"><div class="hs-frame"></div>' +
        tag +
        '<span>' +
        seal(p.rank) +
        (cls === 'hs-pocket' ? p.name : label(p)) +
        '</span></div>'
      )
    }
    // Separate the illustrated banner from the odds table. Choosing a portrait
    // only changes the spotlight, never the active pool.
    const showcase = [4,1,2,3]
    function hero() {
      const p = people[focus]
      const selectors = showcase.map(id => btn(
        'focus-'+id,
        '<img src="'+art(id)+'" alt=""><span>'+people[id].name+'</span>',
        'hs-portrait',
        'aria-pressed="'+(id===focus)+'"'
      )).join('')
      const signature = '<span class="hs-signature"><span>'+seal(p.rank)+
        '<span class="hs-stars">'+star.repeat(p.rank==='UR'?5:4)+'</span></span>'+
        '<strong>'+label(p)+icon('next',20)+'</strong><span>'+p.element+'　/　'+p.job+'</span></span>'
      return '<div class="hs-artboard hs-'+p.rank+'" aria-label="卡池展示">'+
        btn('focus-'+focus,'<img class="hs-key-art" src="'+art(focus)+'" alt="">'+signature,
            'hs-feature','aria-label="查看'+p.name+'的资料"')+
        '<div class="hs-portraits" role="group" aria-label="切换展示角色">'+selectors+'</div></div>'
    }
    function listRates(rates) {
      return (
        '<div class="hs-ratebar">' +
        ranks.map((k) => '<span>' + seal(k) + '<b>' + fmt(rates[k]) + '</b></span>').join('') +
        '</div>'
      )
    }
    function meter(s) {
      return (
        '<div class="hs-limits">' +
        [
          ['SSR', s.srStreak, 10],
          ['UR', s.noUR, 20],
        ]
          .map(
            ([k, v, m]) =>
              '<div class="hs-track hs-' +
              k +
              '"><div><span>' +
              k +
              (k === 'SSR' ? ' 或更高' : '') +
              '保底</span><b>至多 ' +
              (m - v) +
              ' 抽</b></div><div class="hs-pips">' +
              '<i class="hs-on"></i>'.repeat(v) +
              '<i></i>'.repeat(m - v) +
              '</div></div>',
          )
          .join('') +
        '</div>'
      )
    }
    function landing() {
      phase = 'idle'
      live.removeAttribute('data-rarity')
      result = []
      selected = 0
      const s = current()
      if (mission && s.history.length) {
        result = [s.history[0]]
        reveal()
        return showResult(false)
      }
      view.innerHTML =
        '<div class="hs-row hs-banner">' +
        hero() +
        '<div class="hs-copy">' +
        trialNote() +
        '<div class="hs-strap">' +
        star +
        (mission ? '首份支援契约' : '常驻契约召唤') +
        '</div>' +
        '<h2>星海之誓</h2>' +
        '<div class="hs-sub">' +
        (!s.draws
          ? '首抽必得未结识的伙伴'
          : s.noUR >= 19
            ? '下一抽必得 UR 伙伴'
            : s.srStreak >= 9
              ? '下一抽必得 SSR 或 UR 伙伴'
              : '重复契约将强化伙伴') +
        '</div>' +
        '<div class="hs-probability">'+listRates(odds(s)) + '</div>' +
        meter(s) +
        '<div class="hs-wallet">' +
        ticket +
        (test ? '无限试抽' : '契约信 <b>× ' + s.tickets + '</b>') +
        '</div>' +
        '<div class="hs-actions">' +
        btn(
          'one',
          mission ? '召唤支援伙伴' : test ? '试抽一次' : '召唤一次',
          'hs-gold',
          !s.tickets ? 'disabled' : '',
        ) +
        (!mission
          ? btn(
              'ten',
              test ? '试抽十次' : '十连召唤',
              s.tickets >= 10 ? 'hs-gold' : '',
              s.tickets < 10 ? 'disabled' : '',
            )
          : '') +
        '</div>' +
        (!test && s.tickets < 10
          ? '<div class="hs-hint">' +
            (mission ? '使用 1 封契约信，抽到的伙伴将与你并肩作战。' :
              btn('earn', '远征拿信　' + (10 - s.tickets) + ' 封后可十连 ' + icon('next', 13), 'hs-earn')) +
            '</div>'
          : '') +
        '<div class="hs-util">' +
        btn('rates', mission ? '召唤概率' : '爆率设置') +
        (!mission ? btn('history', test ? '试抽记录' : '召唤记录') + (test ? '' : btn('switch', '无限试抽')) +
          btn('quick', s.quick ? '快速揭晓' : '完整演出', 'hs-speed', 'aria-pressed="' + !!s.quick + '" title="切换召唤演出"') : '') +
        '</div>' +
        (mission && !s.tickets ? btn('go', '继续出战', 'hs-gold') : '') +
        '</div></div>'
      view.scrollTop = 0
    }
    const badge = r => '<b class="hs-badge">' + (r.fresh ? '初遇' : '强化') + '</b>'
    let receipt
    function reveal() {
      const s = current()
      const totals = {}
      for (const {id} of result) totals[id] ??= ctx.xp?.(id) ?? (s.copies[id] || 0) * 30
      receipt = globalThis.StarportRules?.('summon.receipt', { rows:result, totals })
      if (receipt) return
      const quality = r => (r.rank === 'UR' ? 6 : r.rank === 'SSR' ? 4 : 2) + Number(r.fresh)
      const fresh = result.filter(r=>r.fresh).length
      receipt = {
        best: result.reduce((best,r,i) => quality(r) > quality(result[best]) ? i : best, 0),
        fresh, xp:(result.length - fresh)*30,
        counts:Object.fromEntries(ranks.map(k=>[k,result.filter(z=>z.rank===k).length])),
        progress:result.map((r,i)=>{
          const copies = result.slice(i+1).filter(v=>v.id === r.id && !v.fresh).length
          const xp = Math.max(0,totals[r.id] - copies * 30)
          return {xp, previous:Math.max(0, xp - (r.fresh ? 0 : 30))}
        }),
      }
    }
    function progress(r) {
      if (test) return '<div class="hs-demo-note">本次为试抽，退出后伙伴和经验均不保留。</div>'
      const { xp, previous } = receipt.progress[selected]
      const level = 1+Math.floor(xp/100), oldLevel = 1+Math.floor(previous/100)
      const heading = r.fresh ? '已加入图鉴' : '重复契约　经验 +30'
      return `<div class="hs-grow">
        <span>${heading}</span><b>${oldLevel < level ? 'Lv.'+oldLevel+' → ' : ''}Lv.${level}</b>
        <small>${xp%100} / 100</small>
        <div class="hs-xp"><i style="--xp:${xp%100}%;--start:${oldLevel < level ? 0 : previous%100}%"></i></div>
      </div>`
    }
    function profile(p, r) {
      const move = window.Campaign?.heroes[p.id]?.cards[4]
      const assist = mission && p.id !== ctx.lead
      const ability = assist ? (window.supportTips?.[p.id] || p.desc) : move ?
        [move.attack && '攻 '+move.attack,move.shield && '盾 '+move.shield,move.heal && '疗 '+move.heal,move.desc].filter(Boolean).join(' · ') : p.desc
      return `<div class="hs-profile">
        <div class="hs-sigil">${seal(p.rank)}<span>${star.repeat(p.rank === 'UR' ? 5 : p.rank === 'SSR' ? 4 : 3)}</span>${r.pity ? '<b>'+r.pity+' 保底</b>' : ''}</div>
        <h2>${label(p)}</h2>
        <div class="hs-sub">${p.element}　·　${p.job}</div>
        <blockquote>「${p.quote}」</blockquote>
        <div class="hs-spell">${window.Ritual?.crest(p.id) || ''}
          <div><b>${p.skill}</b><span>${assist?'邀约支援':'远征绝技'} · ${p.weapon}</span><p>${ability}</p></div>
        </div></div>`
    }
    function grid(walking, anim, ticks) {
      let delay = 0
      const cards = result.map((r,i) => {
        const hidden = walking && !seen.has(i)
        const flip = anim && !hidden && (walking ? i === selected : !seen.has(i) && !current().quick)
        const tag = r.fresh ? badge(r) : r.pity ? '<b class="hs-badge">保底</b>' : ''
        const face = hidden ? '' : picture(r.id, 'hs-pocket', tag)
        const title = hidden ? '翻开第 '+(i+1)+' 张契约牌' :
          '查看第 '+(i+1)+' 抽 '+people[r.id].name+' '+r.rank+(r.fresh?' 初遇':'')+(r.pity?' 保底':'')
        const state = hidden ? ' hs-hidden' : i === selected ? ' hs-selected' : ''
        return btn((hidden ? 'turn-' : 'pick-') + i, face + (hidden || flip ? back : ''),
          'hs-mini'+state+(flip?' hs-flip':''),
          `style="--n:${flip ? delay++ : i}" aria-pressed="${i===selected}" aria-label="${title}"`)
      }).join('')
      const total = ranks.map(k=> {
        const n = receipt.counts[k]
        return n ? '<span class="hs-'+k+'">'+k+' × '+n+'</span>' : ''
      }).join('')
      const xp = test ? 0 : receipt.xp
      const caption = walking ? ticks + (seen.size < result.length ? '点选任意一张翻开' : '已全部揭晓') :
        total + (xp ? '<small>合计经验 +'+xp+'</small>' : '')
      return '<div class="hs-spread"><div class="hs-grid">'+cards+'</div><div class="hs-tally">'+caption+'</div></div>'
    }
    function showResult(anim = true, walking = false) {
      if (disposed || !result.length) return
      stopRitual?.()
      stopRitual = null
      const s = current(), r = result[selected], p = people[r.id]
      const multi = result.length > 1
      if (walking) seen.add(selected)
      phase = walking ? 'walk' : 'result'
      live.dataset.rarity = p.rank
      const selfLead = mission && r.id === ctx.lead
      const remaining = s.tickets >= result.length
      const summary = walking ? `已揭晓 ${seen.size} / ${result.length}　·　第 ${selected+1} 抽` :
        multi ? `十连召唤　·　初遇 ${receipt.fresh} 位` :
          r.fresh ? '新的契约已缔结' : '契约已强化'
      const next = walking ?
        (seen.size < result.length ? btn('skip', '全部揭晓') + btn('next','下一张 '+icon('next',16), 'hs-gold') : btn('skip','查看十连结果','hs-gold')) :
        mission ? btn('go', selfLead ? '前往编队' : '带她出战', 'hs-gold') :
        btn('back','返回召唤') + (remaining ? btn(multi?'ten':'one', multi?'再抽十次':'再抽一次','hs-gold') : btn('earn','远征拿信','hs-gold'))
      const edition = walking||test||mission ? 0 : ctx.edition?.(r.id)
      const note = ctx.collect ? btn('collect',edition===2?'签绘回信':edition?'星箔小笺':'看珍藏卡',edition?'hs-rare-note':'') : ''
      const more = walking || test || mission ? '' :
        `<div class="hs-util hs-links">${note + btn('enlist','上阵编队') + (r.id <= 3 ? btn('invite','一起夜游') : '') + btn('history','召唤记录')}</div>`
      const ticks = !walking ? '' : '<div class="hs-path" aria-hidden="true">' +
        result.map((z,i)=>`<i class="${seen.has(i) ? 'hs-'+ z.rank + ' seen' : ''} ${i===selected?'here':''}"></i>`).join('') + '</div>'
      const hero = multi ? grid(walking, anim, ticks) : `<div class="hs-stage">${ring}${picture(p.id, 'hs-prize',badge(r))}</div>`
      const extra = mission && selfLead ? '她已是本场主战，前往编队选择支援。' : ''
      view.innerHTML = `<div class="hs-row hs-result hs-${p.rank}${multi?' hs-ten':''}${anim?' hs-reveal':''}">
        ${hero}
        <div class="hs-copy">
          ${trialNote()}
          <div class="hs-strap" role="status">${star}${summary}${!test && !walking ? '<small>'+ticket+' × '+s.tickets+'</small>':''}</div>
          ${profile(p,r)}
          <div class="hs-result-note">${progress(r)}${extra}</div>
          <div class="hs-actions">${next}</div>${more}
        </div></div>`
      if (anim) { view.scrollTop=0; sfx(p.rank) }
    }
    function advance() {
      if (phase !== 'walk') return
      if (seen.size === result.length) return unfold(true)
      do { selected = (selected + 1) % result.length } while (seen.has(selected))
      showResult(true,true)
    }
    function unfold(all = false) {
      if (disposed || !['ritual', 'walk'].includes(phase)) return
      selected = all ? receipt.best : 0
      showResult(!all || result.length>1, !all && result.length > 1)
    }
    function run(n) {
      if (disposed || !['idle','result'].includes(phase)) return
      const s = current()
      if (s.tickets < n) return ctx.toast('契约信不足')
      phase = 'ritual'
      seen.clear()
      result = draw(s, n)
      reveal()
      if (!test) {
        ctx.afterDraw(result)
        ctx.save()
      }
      if (disposed) return
      if (s.quick || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches || !window.Ritual) {
        selected = receipt.best
        return showResult(true)
      }
      for (const id of new Set(result.map(r=>r.id))) {
        const image = new Image()
        image.src = art(id)
      }
      live.removeAttribute('data-rarity')
      stopRitual = Ritual.run(view,result,{ asset,sfx,onReady:()=>unfold(false) })
    }
    function key(e) {
      if (dialog.open || ctx.panelOpen?.() || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
      if (e.key === 'Escape') {
        e.preventDefault()
        if (phase==='ritual' || phase==='walk') return unfold(true)
        if (phase==='result' && !mission) return landing()
        if (test) { test=null; return landing() }
        return ctx.leave?.()
      }
      if (phase === 'idle' && !e.shiftKey && ['ArrowLeft','ArrowRight'].includes(e.key)) {
        e.preventDefault()
        const keepFocus = e.target.closest('.hs-portrait')
        focus = showcase[(showcase.indexOf(focus) + (e.key==='ArrowRight'?1:showcase.length-1)) % showcase.length]
        landing()
        if (keepFocus) view.querySelector('.hs-portrait[aria-pressed="true"]')?.focus?.({preventScroll:true})
        return
      }
      if (e.target.closest('button') || ![' ', 'Enter','ArrowRight'].includes(e.key)) return
      if (phase==='ritual' || phase==='walk') {
        e.preventDefault()
        if (phase==='ritual') return unfold()
        advance()
      }
    }
    function details(s, r = s.rates) {
      const { ids, rates } = distribution({ ...s, rates: r })
      return (
        '<div class="hs-forecast"><span>下一抽</span>' +
        listRates(rates) +
        '</div>' +
        '<div class="hs-roster">' +
        ranks
          .flatMap((k) =>
            members[k].map((id) => {
              const p = people[id],
                ok = ids[k].includes(id)
              return (
                '<div><img alt="" src="' +
                art(id) +
                '">' +
                seal(k) +
                '<span>' +
                p.name +
                '</span><b>' +
                (ok ? fmt(rates[k] / ids[k].length) : '首抽排除') +
                '</b></div>'
              )
            }),
          )
          .join('') +
        '</div>'
      )
    }
    function config() {
      const s = current()
      pop(
        mission ? '召唤概率' : test ? '试抽爆率设置' : '爆率设置',
        '<div class="hs-basic">基础概率' +
          (!mission ? '<small>合计须为 100%，最多两位小数</small>' : '') +
          '</div>' +
          (mission
            ? listRates(s.rates)
            : '<div class="hs-inputs">' +
              ranks
                .map(
                  (k) =>
                    '<label>' +
                    seal(k) +
                    '<input aria-label="' +
                    k +
                    ' 基础概率" type="number" step="0.01" min="0" max="100" inputmode="decimal" value="' +
                    s.rates[k] +
                    '" name="' +
                    k +
                    '">%</label>',
                )
                .join('') +
              '</div>') +
          '<div class="hs-preview">' +
          details(s) +
          '</div>' +
          '<div class="hs-rules"><p>首抽必新，同稀有度内等概率。连续 9 抽为 SR，下次保留 UR 基础概率，其余为 SSR。连续 19 抽未获 UR，第 20 抽必得 UR。</p><p>单抽与十连共享保底，逐张结算。获得相应稀有度或更高即重置对应计数。' +
          (mission ? '' : test ? '试抽修改仅限本次试抽。' : '应用后只改变后续概率，保留现有伙伴和保底进度。') +
          '</p></div>' +
          (!mission
            ? '<div class="hs-actions">' +
              btn('default', '恢复默认') +
              btn('apply', test ? '应用到试抽' : '应用至当前存档', 'hs-gold') +
              '</div>'
            : ''),
      )
    }
    function formRates() {
      return Object.fromEntries(ranks.map((k) => [k, dialog.querySelector('[name="' + k + '"]').valueAsNumber]))
    }
    function updatePreview() {
      const r = formRates(),
        ok = validate(r)
      dialog.querySelector('[data-hs="apply"]').disabled = !ok
      dialog.querySelector('.hs-preview').innerHTML = ok
        ? details(current(), r)
        : '<div class="hs-error">当前合计 ' +
          fmt(ranks.reduce((sum, k) => sum + (r[k] || 0), 0)) +
          '，请填写 0 至 100 的概率并确保合计为 100%。</div>'
    }
    function history() {
      const s = current()
      pop(
        test ? '试抽记录' : '召唤记录',
        '<div class="hs-basic">累计 ' +
          s.draws +
          ' 抽<small>保留最近 40 条</small></div><div class="hs-hist">' +
          (s.history
            .map(
              (r) =>
                '<div><small>第 ' +
                r.no +
                ' 抽</small>' +
                seal(r.rank) +
                '<span>' +
                label(people[r.id]) +
                '</span><b>' +
                (r.fresh ? '初遇' : '强化') + (r.pity ? ' · 保底' : '') +
                '</b></div>',
            )
            .join('') || '<p>还没有召唤记录。</p>') +
          '</div>' +
          (test ? btn('clear', '重新开始试抽') : ''),
      )
    }
    let modalReturn = null, modalKey = ''
    function releaseModal() {
      view.inert = false
      const topBar = document.querySelector?.('#bar')
      if (topBar) topBar.inert = false
      const backEl = modalReturn?.isConnected ? modalReturn : (modalReturn?.isConnected === false && modalKey ? view.querySelector?.('[data-hs="' + modalKey + '"]') : null)
      modalReturn = null
      modalKey = ''
      if (!disposed && backEl) backEl.focus?.({ preventScroll: true })
    }
    function closeModal(restore = true) {
      if (!restore) { modalReturn = null; modalKey = '' }
      if (dialog.open) dialog.close()
      releaseModal()
    }
    dialog.addEventListener?.('close', releaseModal)
    function pop(title, html) {
      if (!dialog.open) {
        modalReturn = document.activeElement
        modalKey = modalReturn?.dataset?.hs || ''
      }
      dialog.innerHTML =
        '<div class="hs-modal"><div class="hs-modalhead"><h3>' +
        title +
        '</h3>' +
        btn('close', '×', 'hs-close', 'aria-label="关闭"') +
        '</div>' +
        html +
        '</div>'
      view.inert = true
      const topBar = document.querySelector?.('#bar')
      if (topBar) topBar.inert = true
      dialog.showModal()
      dialog.scrollTop = 0
    }
    function click(e) {
      const b = e.target.closest('[data-hs]')
      if (e.target === dialog) {
        closeModal()
        return
      }
      if (!b || b.disabled) return
      e.stopPropagation()
      const [v, k] = b.dataset.hs.split('-')
      if (v === 'unseal') return unfold()
      if (v === 'skip') return unfold(true)
      if (v === 'next') return advance()
      if (v === 'turn' && phase === 'walk' && result[k] && !seen.has(+k)) {
        selected = +k
        return showResult(true, true)
      }
      if (v === 'one' || v === 'ten') return run(v === 'one' ? 1 : 10)
      sfx('tap')
      switch (v) {
        case 'collect':
          if(!test&&!mission&&phase==='result')return ctx.collect?.(result[selected].id)
          break
        case 'earn':
          return ctx.frontier()
        case 'invite':
          return ctx.invite(result[selected].id)
        case 'enlist':
          return ctx.frontier(result[selected].id)
        case 'quick':
          current().quick = !current().quick
          if (!test) ctx.save()
          landing()
          ctx.toast(current().quick ? '召唤后直接显示结果' : '召唤时播放启封演出')
          break
        case 'focus':
          if (+k !== focus) {
            focus = +k
            landing()
            if (e.detail===0) view.querySelector('.hs-portrait[aria-pressed="true"]')?.focus?.({preventScroll:true})
          } else {
            const p = people[focus]
            pop(
              label(p),
              '<div class="hs-desc">' +
                picture(focus, '') +
                '<div><div>' +
                p.element +
                '  /  ' +
                p.job +
                '</div><div class="hs-skill">' +
                star +
                p.skill +
                '</div><p>' +
                p.desc +
                '</p></div></div>',
            )
          }
          break
        case 'pick':
          if (!result[k] || (phase === 'walk' && !seen.has(+k))) return
          selected = +k
          showResult(false,phase === 'walk')
          view.querySelector('[data-hs="pick-' + k + '"]')?.focus?.({preventScroll:true})
          break
        case 'go':
          ctx.proceed()
          break
        case 'switch':
          test = test ? null : scratch()
          landing()
          ctx.toast(test ? '试抽不消耗契约信，不影响正式保底。' : '已退出试抽，回到正式召唤。')
          break
        case 'clear':
          test = { ...scratch(), rates: { ...test.rates } }
          landing()
          closeModal()
          break
        case 'back':
          landing()
          break
        case 'close':
          closeModal()
          break
        case 'history':
          history()
          break
        case 'rates':
          config()
          break
        case 'default':
          for (const rank of ranks) dialog.querySelector('[name="' + rank + '"]').value = defaults()[rank]
          updatePreview()
          break
        case 'apply': {
          const r = formRates()
          if (!validate(r)) return
          current().rates = r
          if (!test) ctx.save()
          landing()
          closeModal()
          ctx.toast(test ? '已调整试抽概率' : '新概率从下一抽起生效')
        }
      }
    }
    live.addEventListener('click', click)
    document.addEventListener('keydown',key)
    dialog.addEventListener('input', updatePreview)
    dialog.addEventListener('keydown', (e) => e.stopPropagation())
    landing()
    return () => {
      disposed = true
      stopRitual?.()
      document.removeEventListener('keydown',key)
      closeModal(false)
      live.remove()
    }
  }
  window.Pool = { initial, draw, odds, mount }
})()
