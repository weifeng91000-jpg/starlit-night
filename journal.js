'use strict'
;(() => {
  const leaves = ['初到星港', '再次相约', '长夜归航']
  const inscriptions = [
    '你把胸针别反了。别动，我来。弓弦要朝着你心跳的地方。',
    '听见了吗？松开手，珠子就会在壳里唱一小句。是你教我的那句。',
    '它只在你快到家的时候响。这样狐狸就来得及从被窝里钻出来迎接你。',
  ]
  const quotes = [
    '今晚想从哪一件小事开始？',
    '一封私笺，一次并肩，一晚同行。',
    '这几封信，跟着船在海上走了很久。',
  ]
  const index = ['今夜行程', '她的纪念', '战地来信']
  const numerals = ['一', '二', '三', '四', '五', '六']
  const glyphs = ['map', 'heart', 'mail']
  const hint = (n) => n ? `<small class="jr-count">${n}</small>` : ''
  function mount(root, ctx) {
    const { st, by, asset, level, save, sfx, toast, act, music, attire } = ctx
    const book = window.StarRuntime.journal
    let page = 0, hero = st.featured || 1, current = 0, live = true
    let data = book.overview(st)
    let leaf = Math.floor(Math.max(0, data.goals.findIndex(g => g.complete && !g.claimed),
      data.ready ? -1 : data.goals.findIndex(g => !g.claimed)) / 5)
    if (!data.ready && data.pending) page = 2
    if (ctx.inbox && data.posts.some(m => m.stage === ctx.inbox && m.delivered)) {
      current = ctx.inbox
      page = 2
      music(dispatch(st,current).id)
    } else if(ctx.resume) {
      // Only this trip back from an activity restores the book's place.
      // A fresh visit still prioritises unclaimed rewards and incoming letters.
      ;({page,leaf,hero,current}=ctx.resume)
      if(page)music(current?dispatch(st,current).id:hero)
    }
    root.classList.add('jr')
    const iconPin = (id, size) => `<img width="${size}" height="${size}" class="jr-pin" src="${asset('pin' + id + '.webp')}" alt="${data.girls[id-1].title}">`
    const button = (op, value, text, css = '', extra = '') =>
      `<button class="jr-btn ${css}" data-jr="${op}" data-value="${value}" ${extra}>${text}</button>`
    const active = (yes) => `aria-pressed="${!!yes}"`
    const name = id => by(id).name
    const receipt = () => `<span class="jr-receipt">${icon('check', 15)}已领取</span>`
    const ticket = (n) => `<span class="jr-ticket"><img src="${asset('post.webp')}" alt="契约信">${n}</span>`
    function list() {
      const goals = data.goals
      const total = goals.filter(g => g.claimed).length
      return `<header><div><small>目标达成后，可领取一封契约信</small><h2>今夜行程 <em>${total} / ${goals.length}</em></h2></div>
        ${data.ready > 1 ? button('all',0,'全部领取 +' + data.ready,'jr-fill') : ticket(st.pool.tickets)}</header>
        <nav class="jr-sub" aria-label="行程分页">${leaves.map((title,i) =>
          button('leaf', i, title + hint(goals.slice(i * 5, i * 5 + 5).filter(g => g.complete && !g.claimed).length), '', active(leaf === i))
        ).join('')}</nav>
        <div class="jr-items">${goals.slice(leaf * 5, leaf * 5 + 5).map(g =>
          `<div class="jr-goal${g.claimed ? ' settled' : ''}">
            <i>${String(g.id).padStart(2,'0')}</i>
            <div><h3>${g.title}${g.target > 1 ? `<em>${g.value} / ${g.target}</em>` : ''}</h3><p>${g.text}</p></div>
            ${g.claimed ? receipt() : g.complete ? button('claim',g.id,'领取 +1','jr-fill',`aria-label="领取${g.title}契约信"`) :
              button('go',g.id,'前往'+icon('next',14),'jr-link',`aria-label="前往${g.title}"`)}
          </div>`).join('')}</div>
        <footer>${ticket(st.pool.tickets)} <span>每个目标限领一次</span>${button('summon',0,'契约召唤 '+icon('next',14))}</footer>`
    }
    function souvenirs() {
      const h = data.girls[hero-1], wearing = data.pin === hero
      const night = window.Afterhours.progress(st, hero)
      const playing = st.runs[hero] && st.runs[hero].phase !== 'end'
      const pair = (op, title, v, total, sub) => button(op, hero,
        `<span class="jr-seal ${v ? 'filled' : ''}">${icon(v ? 'check' : 'star',17)}</span><div><h3>${title} <em>${v} / ${total}</em></h3><p>${sub}</p></div>${icon('next',16)}`, 'jr-line')
      return `<header><div><small>主线、私笺、夜游各收录一次</small><h2>她的纪念 <em>${data.girls.filter(g=>g.earned).length} / 3</em></h2></div>
        ${button('memory',hero,'回忆长廊 ' + icon('next',15),'jr-link')}</header>
        <nav class="jr-sub" aria-label="查看她的纪念">${data.girls.map(p => button('girl',p.id,
          `${p.earned ? iconPin(p.id, 28) : ''}${name(p.id)}`,'',active(p.id===hero))).join('')}</nav>
        <div class="jr-jewel">
          ${button('enlarge',hero,iconPin(hero, 108),'jr-gem',`aria-label="放大${h.title}"`)}
          <div><small>${h.earned ? '「' + name(hero) + '的赠礼」' : '纪念胸针　印记 ' + h.stamps + ' / 3'}</small>
          <h2>${h.title}</h2>${h.earned ? button('wear', wearing ? 0 : hero, wearing ? '已佩戴 · 摘下' : '佩戴到主页', 'jr-fill')
             : `<p>集齐印记，佩戴到主页</p>`}</div>
        </div>
        ${h.earned ? `<p class="jr-quote">「${inscriptions[hero-1]}」</p>` : ''}
        <div class="jr-items">
          ${pair('start','主线邀约',h.invitations,h.total, (playing ? '继续 · ' : '') + by(hero).chapter)}
          ${pair('date','两人的私笺',h.privateNotes,h.notes,Wardrobe.catalog[hero][attire(hero)].location + ' · 换装可赴不同的约')}
          ${pair('night','夜游邀约',h.nights,3,(night.running ? '继续 · ' : '') + night.title)}
        </div>`
    }
    function mail() {
      const selected = data.posts.find(entry => entry.stage === current && entry.delivered)
      const n = data.posts.filter(p => p.delivered).length
      if (!selected) return `<header><div><small>每章首领战首胜后收到一封信</small><h2>战地来信 <em>${n} / 6</em></h2></div>
        ${button('frontier',0,'前往远征 ' + icon('next',15),'jr-link')}</header>
        <div class="jr-items jr-inbox">${data.posts.map((entry,i) => {
          const info = dispatch(st,entry.stage), unread = entry.answer === -1
          return button(entry.delivered ? 'open' : 'frontier',entry.stage,
            `${entry.delivered ? `<img src="${asset('asset'+info.id+'.webp')}" alt="">` : `<span class="jr-cork">${icon('lock',17)}</span>`}
            <div><small>第${numerals[i]}章　·　${entry.delivered ? info.senderName : '通关 ' + (i+1) + '-5'}</small>
            <h3>${entry.delivered ? info.title : '尚在路上'}</h3></div>
            <span class="jr-postmark">${entry.delivered ? unread ? '待回复' : '已回信' : '远征'}${icon('next',14)}</span>`,
            'jr-line jr-mail ' + (entry.delivered ? unread ? 'new' : '' : 'muted'))
        }).join('')}</div>`
      const {stage,answer} = selected, l = dispatch(st,stage)
      const paragraphs = lines => lines.map(line => '<p>'+line+'</p>').join('')
      return `<header class="jr-letter-head">${button('open',0,icon('back',16)+' 信箱','jr-link')}
        <span>第${numerals[stage/5-1]}章 · ${l.senderName}来信</span></header>
        <section class="jr-letter">
          <h2>${l.title}</h2>${paragraphs(l.body)}
          <div class="jr-sign">${l.senderName} ${icon('star',17)}</div>
          ${answer < 0 ? `<small>选一封回信寄出 · 寄出后保留这次选择</small>
            <div class="jr-answers">${l.choices.map((c,i)=>button('reply',i,'<kbd class="jr-kbd">'+(i+1)+'</kbd>'+icon('mail',19)+c.label)).join('')}</div>` :
            `<blockquote>我的回信　「${l.choices[answer].label}」</blockquote>
            <div class="jr-return"><h3>${l.senderName}的回音</h3>${paragraphs(l.choices[answer].response)}</div>`}
        </section>`
    }
    function render(keep = false, focus = '') {
      if (!live) return
      data = book.overview(st)
      const old = keep ? root.scrollTop : 0
      const n = page === 2 && current ? dispatch(st,current).id : hero
      const picture = asset('asset' + n + '.webp')
      const art = page === 0 ? asset('port0.jpg') : picture
      const chapter = data.girls[n-1]
      root.innerHTML = `<section class="jr-book jr-page${page}">
        <aside class="jr-flyleaf" style="--jr-photo:url('${art}')">
          <div class="jr-border"></div>
          <div class="jr-sheet">
            ${page ? `<small>${name(n)}　·　Lv.${level(n)}　好感 ${st.bonds[n]||0}</small>` : `<small>绯色后宫　·　星夜契约</small>`}
            <h2>${page === 0 ? '星港手账' : page === 1 ? chapter.title : current ? name(n)+'的信' : '海上邮局'}</h2>
            <p>${quotes[page]}</p>
          </div>
          <nav class="jr-tabs" aria-label="手账目录">${index.map((title,i) =>
            button('page',i,icon(glyphs[i],19)+title+hint([data.ready, 0, data.pending][i]),'',active(i === page))).join('')}</nav>
        </aside>
        <article class="jr-paper">${[list,souvenirs,mail][page]()}</article>
      </section>`
      root.scrollTop = old
      if (focus) {
        const target = root.querySelector(focus)
        target?.focus({preventScroll:true})
        if (target && target.getBoundingClientRect().bottom > root.getBoundingClientRect().bottom) target.scrollIntoView({block:'nearest'})
      }
    }
    function jump(g) {
      const key = { start:'invitations', night:'nights', date:'privateNotes' }[g.route]
      const next = data.girls.find(c => c.id === hero && !c[key]) || data.girls.find(c => !c[key])
      if (g.route === 'pin') {
        page = 1
        hero = [...data.girls].sort((a,b)=>b.stamps-a.stamps)[0].id
        music(hero)
      } else if (g.route === 'mail') {
        if (!data.pending) return act.frontier()
        page = 2
        current = data.posts.find(m => m.delivered && m.answer<0).stage
      } else return act[g.route](next?.id || hero)
      render()
    }
    function tap(e) {
      const b = e.target.closest('button[data-jr]')
      if (!live || !b || b.disabled || !root.contains(b)) return
      const op = b.dataset.jr, v = +b.dataset.value, focused = b.matches(':focus-visible')
      sfx('tap')
      if (op === 'page') { current = 0; page = v; music(hero) }
      else if (op === 'leaf') leaf = v
      else if (op === 'girl') { hero = v; music(v) }
      else if (op === 'open') { current = v; if (v) music(dispatch(st,v).id) }
      else if (op === 'go') return jump(data.goals[v-1])
      else if (op === 'claim' || op === 'all') {
        const total = data.goals.filter(g => (op === 'all' || g.id === v) && book.claim(st, g.id)).length
        if (total) { save(); sfx('win'); toast('收到契约信 × ' + total + '　现有 ' + st.pool.tickets + ' 封') }
      } else if (op === 'wear') {
        if (book.wear(st,v)) { save(); sfx('magic'); toast(v ? '已将「' + data.girls[v-1].title + '」别在主页手账上' : '已摘下胸针') }
      } else if (op === 'enlarge') {
        const jewel = data.girls[v-1]
        return ctx.enlarge(jewel.title, iconPin(v, 348), jewel.earned ? inscriptions[v-1] :
          '与' + name(v) + '达成主线结局，收录私笺与夜游结局，即可获得。')
      } else if (op === 'reply') {
        if (book.reply(st,current,v)) { save(); sfx('magic') }
      } else return act[op](v)
      render(['wear','reply','claim','all'].includes(op), focused ? `[data-jr="${op}"][data-value="${v}"]` : '')
      if (op === 'reply') root.querySelector('.jr-return')?.scrollIntoView({block:'nearest'})
    }
    function key(e) {
      if (!live || e.altKey || e.ctrlKey || e.metaKey || e.isComposing || e.repeat) return
      if (globalThis.document?.querySelector?.('dialog[open]')) return
      if (page === 2 && current) {
        const selected = data.posts.find(entry => entry.stage === current && entry.delivered)
        if (selected && selected.answer < 0 && (e.key === '1' || e.key === '2')) {
          const idx = +e.key - 1
          if (book.reply(st, current, idx)) {
            e.preventDefault()
            save()
            sfx('magic')
            render(true)
            root.querySelector?.('.jr-return')?.scrollIntoView?.({ block: 'nearest' })
          }
          return
        }
        if (e.key === 'Backspace' || e.key === 'ArrowLeft') {
          e.preventDefault()
          const prev = current
          current = 0
          sfx('tap')
          render(false, `[data-jr="open"][data-value="${prev}"]`)
          return
        }
        return
      }
      if (/^[1-3]$/.test(e.key)) {
        const next = +e.key - 1
        if (next !== page) {
          e.preventDefault()
          current = 0
          page = next
          sfx('tap')
          music(hero)
          render()
        }
        return
      }
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        const delta = e.key === 'ArrowRight' ? 1 : 2
        if (page === 0) {
          e.preventDefault()
          leaf = (leaf + delta) % 3
          sfx('tap')
          render()
        } else if (page === 1) {
          e.preventDefault()
          hero = ((hero - 1 + delta) % 3) + 1
          sfx('tap')
          music(hero)
          render()
        }
        return
      }
      if (page === 0 && /^[Aa]$/.test(e.key) && data.ready > 0) {
        const total = data.goals.filter(g => book.claim(st, g.id)).length
        if (total) {
          e.preventDefault()
          save()
          sfx('win')
          toast('收到契约信 × ' + total + '　现有 ' + st.pool.tickets + ' 封')
          render(true)
        }
      }
    }
    root.addEventListener('click',tap)
    globalThis.document?.addEventListener?.('keydown',key)
    render()
    return {
      place:()=>({page,leaf,hero,current}),
      back() { if (page !== 2 || !current) return false; current = 0; render(); return true },
      dispose() {
        live = false
        root.removeEventListener('click',tap)
        globalThis.document?.removeEventListener?.('keydown',key)
      },
    }
  }
  window.Logbook = { mount }
})()

