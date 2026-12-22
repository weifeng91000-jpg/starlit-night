// The harbor is a single selection surface. The campaign slots still belong to main.js.
;(() => {
  const crest = `<svg class="port-crest" viewBox="-42 -42 84 84" fill="none" aria-hidden="true">
    <path fill="#fff6db" d="M19-27A31 31 0 1 0 31 10A28 28 0 1 1 19-27Z"/>
    <circle r="34" stroke="#fae4be" stroke-dasharray="1 5"/><path d="M-39 0H39M0-40V40M-19 19L20-19" stroke="#fff1d4" stroke-width=".8"/>
    <path fill="currentColor" d="M0-38C4-10 9-4 32 0C10 3 4 9 0 34C-4 10-11 4-32 0C-10-3-3-10 0-38Z"/>
    <path d="M-21-21Q0-17 0 0Q-16 2-21-21M21-21Q0-17 0 0Q16 2 21-21M-17 18Q-13 3 0 0Q-1 16-17 18M17 18Q13 3 0 0Q1 16 17 18" fill="#ffe2ae" stroke="#fff5d4"/>
    <path d="M0-14L9 0L0 14L-9 0Z" fill="#b62d48" stroke="#8a3247"/><path fill="#fffadc" d="M0-8L2-2L7 0L2 2L0 8L-2 2L-7 0L-2-2Z"/>
    <path fill="#fff3c6" d="M26-32l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z"/></svg>`
  const emblem = (key)=>`<svg class="oath-emblem" aria-hidden="true" viewBox="0 0 72 72" fill="none">
    <path d="M36 1L44 10L58 14L62 28L71 36L62 44L58 58L44 62L36 71L28 62L14 58L10 44L1 36L10 28L14 14L28 10Z" fill="var(--stone)" stroke="currentColor"/>
    <circle cx="36" cy="36" r="24" stroke="currentColor" opacity=".5"/>
    <circle cx="36" cy="36" r="26" stroke="currentColor" stroke-dasharray="1 4"/>
    ${key==='story'?`<g transform="rotate(-13 36 36)"><path d="M16 25H55V50H16Z" fill="#ffe4b0" stroke="#ba8c58"/><path fill="#fff3d9" stroke="#d3a16d" d="M16 25L35 40L55 25Z M16 50L31 36L35 40L40 36L55 50Z"/>
    <circle cx="35" cy="38" r="7" fill="#9a2239" stroke="#ffe3a4"/><path d="M35 33L36 37L40 38L36 39L35 43L34 39L30 38L34 37Z" fill="#ffda93"/></g>
    <path fill="#fff8dc" stroke="#ad774d" stroke-width=".6" d="M42 45Q46 19 69 5L66 17L58 21L64 20L59 29L50 32L55 32L45 40Z"/><path stroke="#c89d63" d="M40 50L65 11"/>`:key==='heart'?`
    <path d="M36 53C10 36 17 18 29 22Q34 23 36 28Q43 16 52 25C61 36 44 47 36 53Z" fill="#f59b9f" stroke="#ffe7c2" stroke-width="2"/>
    <path d="M37 30Q38 36 45 37Q38 38 37 45Q36 38 29 37Q36 36 37 30M40 19Q43 26 50 27Q43 28 40 35Q39 28 32 27Q39 26 40 19" fill="#fff7db"/>`:`
    <path d="M44 17A19 19 0 1 0 55 39A16 16 0 0 1 44 17" fill="#ffeac7"/>
    <path d="M45 18Q46 29 57 30Q46 31 45 42Q43 31 33 30Q43 29 45 18Z" fill="#fff"/>
    <path d="M12 52Q28 48 53 23M16 57Q35 52 61 22" stroke="currentColor" stroke-width="1"/>`}
    <path fill="currentColor" d="M0 36L6 33L9 36L6 39ZM72 36L66 33L63 36L66 39Z"/>
    </svg>`
  const arrow = '<svg aria-hidden="true" class="az-arrow" width="28" height="14" viewBox="0 0 28 14"><path d="M0 7H25L18 2M25 7L18 12" fill="none" stroke="currentColor"/><path fill="currentColor" d="M11 7L15 4L19 7L15 10Z"/></svg>'
  const talks = {
    1: [
      ['今晚没有箭，肩带也松了……', '过来，我想试试你能抱紧多久。'],
      ['别只盯着我的后背看……', '手指伸过来，替我把这截紫纱拉住。'],
      ['露台风凉，我腿有点软……', '贴近些，把你的体温分我一半。'],
      ['她们三个都在偷瞄你……', '今晚第一杯交杯酒，先喂给我好不好？'],
    ],
    2: [
      ['水珠顺着锁骨滑进去了……', '你不凑近一点，怎么帮我擦干？'],
      ['今晚不当祭司了……', '只想缩在你怀里，听你心跳变快。'],
      ['纱衣湿透贴在身上好热……', '抱我去软榻那边，别让人看见。'],
      ['挨得这么近，连你呼吸变粗都听清了……', '今晚最后一个愿望，是让你别停下。'],
    ],
    3: [
      ['红线一头系在我腰窝的金铃上……', '你敢顺着摸进来解开它吗？'],
      ['外褂滑下来就别拢了……', '反正今晚门锁死了，只跳给你一个人看。'],
      ['我的尾巴根很敏感的……', '只许你揉，弄乱了得赔我一整晚。'],
      ['红线绕过她们几个，还是缠紧你手腕啦……', '今夜先宠宠狐狸好不好？'],
    ],
    4: [
      ['杯口沾着本王的红酒……', '过来坐近些，今晚用嘴接着喝。'],
      ['黑丝腿环勒得有些紧……', '傻站着干嘛？还不蹲下来替本王松一松。'],
      ['龙火把身子烧得滚烫……', '替我解开后背那枚金扣，今晚这扇门你不准出。'],
      ['她们三个都在等你翻牌子……', '先躺到本王身边，看谁敢跟你抢。'],
    ],
  }
  const deepTalks = {
    1: '手腕还留着昨晚紫缎带缠过的红印……今夜不许关灯，我要看着你亲。',
    2: '一被你抱进怀里浑身就软成水了……今晚别隔着白纱了，好不好？',
    3: '耳朵一碰到你的呼吸就发麻……坏心眼，今晚狐狸就任你欺负到底了。',
    4: '王冠早卸了，金链也在你掌心里……天亮之前，本王每一寸都归你管。',
  }
  const elements = ['', 'moon', 'water', 'wind', 'fire']
  const fireSvg =
    '<svg class="i i-fire" aria-hidden="true" width="20" height="20" viewBox="0 0 32 32" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" fill="none"><path d="M16 2C18 9 26 12 26 20A10 10 0 0 1 6 20C6 14 11 11 12 7C12 10 15 11 16 2ZM16 15C14 18 12 19 12 22A4 4 0 0 0 20 22C20 19 18 18 16 15Z"/></svg>'
  const filmSvg =
    '<svg class="i i-film" aria-hidden="true" width="16" height="16" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="26" height="20" rx="3"/><path d="M13 12L21 16L13 20Z" fill="currentColor"/></svg>'
  const crusadeGlyphFallback =
    '<svg class="harbor-glyph" width="52" height="52" viewBox="0 0 72 72" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" fill="none" stroke-linecap="round" stroke-linejoin="round"><circle cx="36" cy="38" r="23" fill="#4f1433" stroke="#ffd98a" stroke-width="2.2"/><path d="M18 54L52 20M52 20H43M52 20V29" stroke="#fff4d6" stroke-width="3.6"/><path d="M54 54L20 20M20 20H29M20 20V29" stroke="#ffd16b" stroke-width="3.6"/><path d="M22 18L27 8L36 15L45 8L50 18Z" fill="#ffd66b" stroke="#fff6cf" stroke-width="1.5"/><path d="M36 29L43 38L36 47L29 38Z" fill="#e6396b" stroke="#fff2cf" stroke-width="1.8"/></svg>'
  const spotMap = [
    [1, 'left:8%;top:14%;width:23%;height:71%;z-index:2', '44%', '89%', '14%', '4%', '1.25', 'right'],
    [4, 'left:31%;top:15%;width:38%;height:72%;z-index:1', '31%', '88%', '-7%', '3%', '1.24', 'right'],
    [2, 'left:51%;top:14%;width:18.5%;height:53%;z-index:2', '53%', '93%', '8%', '5%', '1.26', 'left'],
    [3, 'left:69.5%;top:11%;width:23.5%;height:69%;z-index:2', '48%', '93%', '-12%', '4%', '1.24', 'left'],
  ]
  const crusadeNavItems = [
    ['squad', '出战编队'],
    ['cards', '契约召唤'],
    ['team', '后宫侍寝'],
    ['fitting', '3D 试衣间'],
    ['sea', '春宵回想'],
  ]
  function crusadeProgress(st) {
    const cs = window.StarCrusade?.loadState?.()
    if (!cs) return progress(st)
    const done = cs.cleared?.length || 0
    if (done >= 12) return '全 12 关制霸'
    const next = window.StarCrusade.STAGES?.[done] || { code: '1-1' }
    return '下一关 ' + next.code
  }
  function bondStage(n) {
    return n >= 15 ? '缠绵' : n >= 6 ? '侍寝' : n >= 2 ? '微醺' : '初识'
  }
  function header(n, sound, settings, stamp, ledger, pin, rehearsal=false) {
    const pending = ledger ? ledger.ready + ledger.pending : 0
    const badge = ledger?.pin ? `<img class="port-pin" src="${pin}" alt="${ledger.girls[ledger.pin - 1].title}">` : icon('book', 21)
    const logTitle = !pending ? '星港手账' : `星港手账 · ${ledger.ready} 项可领取 · ${ledger.pending} 封待回复`
    const demoBtn = rehearsal ? '' : (window.StarCrusade
      ? `<button class="port-demo is-review-btn round" onclick="G.reviewConsole()" aria-label="立项评审台" title="立项评审一键演示台（送50抽/满绯欲爆衣大招/一键全解锁视频CG）">${icon('star', 14)}<span>评审台</span></button>`
      : `<button class="port-demo round" onclick="G.showcase()" aria-label="玩法试演" title="立项核心闭环一键试演（抽卡/战斗/换装/视频）">${icon('play', 14)}<span>试演</span></button>`)
    const summonClick = window.StarCrusade ? "G.crusade('gacha')" : 'G.summon()'
    const logBtn = window.StarCrusade
      ? ''
      : `<button class="port-log round" aria-label="${logTitle}" title="${logTitle}" onclick="G.logbook()">${badge}<span>手账</span>${pending ? `<i>${pending}</i>` : ''}</button>`
    return `<div class="port-head">
    ${rehearsal?'<button class="port-logo rv-logo" onclick="G.showcase()" aria-label="返回星港试演">'+crest+'<div>试演中<small>切 换 场 景</small></div></button>':
      '<div class="port-logo">'+crest+'<div>绯色后宫<small>星 夜 契 约</small></div></div>'}
    <div class="port-tools">
    ${demoBtn}
    ${logBtn}
    <button class="port-ticket" aria-label="契约信 ${n}，前往召唤" title="契约信 · 前往二十群芳召唤" onclick="${summonClick}">${stamp ? `<img src="${stamp}" alt="">` : icon('ticket',25)}<b>${n}</b>${icon('plus', 16)}</button>
    <span id="audio">${sound}</span>${settings}</div></div>`
  }
  function backdrop(asset, id, key) {
    return Wardrobe.scenery(asset, id, key)
  }
  function nightLink(st, id, album = false) {
    const entry = window.Afterhours?.progress(st, id)
    if (!entry) return ''
    if (!album) return `<button class="az-route az-night" data-port="after">${emblem('moon')}<span><b>${entry.running?'继续夜游':'深夜幽会'}</b><small>${entry.seen}/${entry.total} · 动态视频</small></span>${arrow}</button>`
    const { seen, total, title, running } = entry
    return `<button class="night-link" ${album ? 'onclick="G.afterhours(' + id + ')"' : 'data-port="after"'}>
      ${icon('moon', 17)}<b>${running ? '继续夜游' : '夜游邀约'}</b><span>${title}</span>
      <small>${seen} / ${total}</small>${icon('next', 15)}</button>`
  }
  function progress(st) {
    const p = st.campaign
    if (p?.battle) return '继续战斗'
    if (p?.cleared === 30) return '全章通关'
    const n = p?.cleared || 0
    return '下一关 ' + (Math.floor(n / 5) + 1) + '-' + (1 + n % 5)
  }
  function mount(app, ctx) {
    const { mains, queen, asset, level, shown, st, save, sfx, soloHero } = ctx
    const sofaOrder = queen ? [mains[0], queen, mains[1], mains[2]].filter(Boolean) : mains
    let active = sofaOrder.find((p) => p.id === (soloHero || st.featured)) || mains[0],
      line = 0,
      ensemble = !soloHero,
      focused = false,
      firstPeek = true,
      peekTimer
    const running = (id) => st.runs[id] && st.runs[id].phase !== 'end'
    const verb = (id) => (running(id) ? '继续邀约' : shown(id) ? '再次邀约' : '主线讨伐')
    const choices = sofaOrder
      .map((p) => {
        const isUr = p.id === 4
        const pic = isUr
          ? `<img class="thumb" src="${asset('asset4.webp')}" alt="">`
          : Wardrobe.picture(asset, p.id, 'field', 'thumb')
        return `<button class="port-person${isUr ? ' is-ur' : ''}" data-girl="${p.id}" aria-label="选择${p.rank ? p.rank + ' ' : ''}${p.name}" aria-pressed="${p === active}">
      <span>${pic}${isUr ? '<em class="ur-tag">UR</em>' : ''}</span><b>${p.name}</b>${!isUr && running(p.id) ? '<i></i>' : ''}
     </button>`
      })
      .join('')
    const gems = sofaOrder
      .map((p) => `<button class="boudoir-gem${p.id === 4 ? ' is-ur' : ''}" data-focus="${p.id}"><i>${p.id === 4 ? 'UR' : 'SSR'}</i><b>${p.name}</b></button>`)
      .join('')
    app.innerHTML = `<div class="port is-ensemble" data-drawer="right">
      <div class="port-stage"></div>
      <button class="port-character" data-port="talk" title="交谈"></button>
      <div class="boudoir-invite">
        <span class="boudoir-lead"><i></i>轻触推镜私语</span>
        <div class="boudoir-gems" role="group" aria-label="点选寝宫女主">${gems}</div>
        <button class="boudoir-art" data-port="zoom" aria-label="全屏鉴赏寝宫原画" title="全屏鉴赏寝宫原画">${icon('full', 16)}</button>
      </div>
      <div class="port-hud">
        <div class="hud-top">
          <div class="port-choices" role="group" aria-label="切换角色">${choices}</div>
          <div class="port-ctrls">
            <button class="port-view" data-port="viewmode" aria-label="切换单人立绘" title="切换单人触碰立绘 / 星夜合照（G）">${icon('eye', 17)}<span>单人触碰</span></button>
            <button class="port-zoom" aria-label="欣赏原画" data-port="zoom" title="欣赏高清互动原画">${icon('full', 19)}</button>
            <button class="port-unfocus" data-port="unfocus" aria-label="返回全景合照" title="返回四人全景卧榻（Esc）">${icon('close', 17)}</button>
          </div>
        </div>
        <section class="az-bio">
          <div class="port-copy"></div>
          <button class="port-line" data-port="talk" aria-live="polite"></button>
          <div class="bliss-strip" role="group" aria-label="角色解锁进度"></div>
        </section>
        <section class="port-side" aria-label="邀约与战斗">
         <button class="az-route az-main" data-port="go">${emblem('story')}<span class="port-start"></span>${arrow}</button>
         <button class="az-route az-date" data-port="date">${emblem('heart')}<span class="date-start"></span>${arrow}</button>
         <div class="port-night"></div>
        </section>
      </div>
      <section class="az-rack" hidden>
        <div class="az-racktitle">今夜装扮 <small class="attire-count"></small><button data-port="rack" aria-label="关闭装扮">${icon('close',17)}</button></div>
        <div class="port-outfits" role="group" aria-label="选择服装"></div>
      </section>
      <nav class="port-foot${window.StarCrusade ? ' is-crusade-nav' : ''}" aria-label="大厅菜单">${(window.StarCrusade ? crusadeNavItems : [
        ['sea', '星港海图'],
        ['cards', '契约召唤'],
        ['team', '伙伴图鉴'],
        ['blade', '武器试炼'],
        ['fitting', '3D 试衣间'],
        ['book', '回忆长廊'],
      ]).map(([k, title]) => {
        const dot = (k === 'cards' && st.pool.tickets) ||
          (!window.StarCrusade && k === 'blade' && st.pool.owned?.some((u) => !st.trained?.[u])) ||
          (!window.StarCrusade && k === 'book' && st.campaign && ((window.Campaign?.homeward?.list?.(st) || []).some((s) => s.open && !s.read) || (window.Campaign?.keepsake?.all?.(st.campaign) || []).some((s) => s.open && !s.replies.length)))
        const glyph = k === 'squad'
          ? (harborGlyph('blade') || crusadeGlyphFallback)
          : k === 'sea' && window.StarCrusade
            ? (harborGlyph('cinema') || harborGlyph('frontier') || crusadeGlyphFallback)
            : k === 'sea'
              ? (harborGlyph('frontier') || crusadeGlyphFallback)
              : harborGlyph(k)
        return `<button data-port="${k}"><span class="port-badge">${glyph}${dot ? '<i></i>' : ''}</span>${title}</button>`
      }).join('')}
       <button data-port="frontier" class="az-expedition"><img src="${asset('isle'+ Math.min(6,1+Math.floor((st.campaign?.cleared||0)/5))+'.webp')}" alt="">
        <span class="az-star">${window.StarCrusade ? (harborGlyph('crusade') || crusadeGlyphFallback) : harborGlyph('frontier')}</span>
        <span class="az-gate"><b>${window.StarCrusade ? '星夜讨伐' : '星夜远征'}</b><small>${crusadeProgress(st)}</small></span>${arrow}
       </button>
      </nav>
    </div>`
    const root = app.querySelector('.port')
    const q = (s) => root.querySelector(s)
    const now = () => (active.id <= 3 ? Wardrobe.current(st, active.id) : st.viewed?.[55] ? 'unveiled' : 'royal')
    let live, portraitEyes
    function speak() {
      const { id, name } = active
      const bond = st.bonds[id] || 0
      const deep = bond >= 5 ? deepTalks[id] : ''
      let texts
      if (id === 4) {
        const qSuit = Wardrobe.queen?.[now()]
        texts = [deep, window.StarRuntime?.returning?.greeting?.(st, 4), qSuit?.lead, ...talks[4].map((a) => a.join(''))].filter(Boolean)
      } else {
        const trace = (window.Afterhours?.keepsakes(st, id) || []).find(item => item.latest)
        texts = [deep, window.StarRuntime?.returning?.greeting(st,id), trace?.line, Wardrobe.catalog[id][now()].lead, ...talks[id].map((a) => a.join(''))].filter(Boolean)
      }
      q('.port-line').innerHTML = `<span>「${texts[line % texts.length]}」</span><b>···</b>`
      q('.port-line').title = '轻触继续倾听' + name + '的私语'
    }
    function applyCamera(id) {
      const spec = spotMap.find((s) => s[0] === id) || spotMap[1]
      root.dataset.drawer = spec[7]
      root.style.setProperty('--fx', focused && ensemble ? spec[4] : '0%')
      root.style.setProperty('--fy', focused && ensemble ? spec[5] : '0%')
      root.style.setProperty('--fs', focused && ensemble ? spec[6] : '1')
    }
    function update() {
      const { id, name, chapter, job, skill: heroSkill } = active
      const isUr = id === 4
      const csNow = window.StarCrusade?.loadState?.()
      const bond = csNow ? window.StarCrusade.heroBond(st, csNow, id) : st.bonds[id] || 0
      const dispLv = csNow ? Math.max(level(id), window.StarCrusade.heroLevel(st, csNow, id)) : level(id)
      ctx.musicTheme?.(isUr ? st.featured || 1 : id)
      const key = now(),
        look = isUr ? Wardrobe.queen?.[key] : Wardrobe.catalog[id][key]
      root.classList.toggle('is-ensemble', ensemble)
      root.classList.toggle('is-focused', ensemble && focused)
      root.dataset.scene = String(id)
      root.dataset.look = isUr ? 'field' : key
      applyCamera(id)
      root
        .querySelectorAll('[data-girl]')
        .forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.girl) === id)))
      root
        .querySelectorAll('[data-focus]')
        .forEach((b) => b.setAttribute('aria-pressed', String(focused && Number(b.dataset.focus) === id)))
      live?.dispose()
      live = null
      q('.port-character').hidden = ensemble
      q('.boudoir-invite').hidden = !ensemble || focused
      q('.port-unfocus').hidden = !ensemble
      q('.port-view').innerHTML = `${icon(ensemble ? 'eye' : 'team', 17)}<span>${ensemble ? '单人触碰' : '星夜合照'}</span>`
      q('.port-view').title = ensemble ? '切换为单人立绘与六处敏感触碰（G）' : '返回四人绯夜寝宫合照（G）'
      q('.port-view').setAttribute('aria-label', ensemble ? '切换单人立绘' : '切换星夜合照')
      if (ensemble) {
        const existingSpots = root.querySelectorAll('.ens-spot')
        if (existingSpots.length) {
          existingSpots.forEach((b) => {
            const sid = Number(b.dataset.spot)
            const p = sofaOrder.find((u) => u.id === sid)
            const sel = focused && sid === id
            b.classList.toggle('is-active', sel)
            b.setAttribute('aria-pressed', String(sel))
            if (p) b.setAttribute('aria-label', sel ? '与' + p.name + '私语交谈' : '推镜聚焦' + p.name)
          })
        } else {
          const spots = spotMap
            .map(([sid, box, bx, by]) => {
              const p = sofaOrder.find((u) => u.id === sid)
              if (!p) return ''
              const ur = sid === 4,
                sel = focused && sid === id
              return `<button class="ens-spot${ur ? ' is-ur' : ''}${sel ? ' is-active' : ''}" data-spot="${sid}" style="${box};--bx:${bx};--by:${by}" aria-label="${sel ? '与' + p.name + '私语交谈' : '推镜聚焦' + p.name}" aria-pressed="${sel}"><span class="ens-tag"><i>${ur ? 'UR' : 'SSR'}</i><b>${p.name}</b></span></button>`
            })
            .join('')
          q('.port-stage').innerHTML = `<div class="ens-stage"><div class="ens-glow"><img src="${asset('palace.webp')}" alt=""></div><div class="ens-frame"><img class="ens-photo" src="${asset('palace.webp')}" alt="绯夜寝宫合照：紫弦、焰姬、璃歌、绯雪"><div class="boudoir-candle"></div><div class="ens-spots${firstPeek ? ' peek' : ''}">${spots}</div></div><div class="velour-haze"></div></div>`
          portraitEyes = window.StarBlink?.mount(q('.ens-photo'), asset, true)
          if (firstPeek) {
            firstPeek = false
            clearTimeout(peekTimer)
            peekTimer = setTimeout(() => q('.ens-spots')?.classList.remove('peek'), 2600)
          }
        }
      } else {
        clearTimeout(peekTimer)
        portraitEyes?.dispose()
        portraitEyes = null
        const extra3dKey = (csNow?.wardrobe3d?.[id] === 'bunny' || csNow?.wardrobe3d?.[id] === 'towel') ? csNow.wardrobe3d[id] : null
        const hasExtra3dSolo = !!(window.StarCrusade && extra3dKey && Wardrobe.available3d?.(st, id, extra3dKey))
        if (hasExtra3dSolo) {
          const extraSrc = asset(extra3dKey + id + '.webp')
          q('.port-stage').innerHTML = `<div class="velour-glow"><img src="${extraSrc}" alt=""></div><div class="velour-paint stage-print queen-stage"><img src="${extraSrc}" alt="${name}"></div><div class="velour-haze"></div>`
        } else if (isUr) {
          const queenArtSrc = asset(csNow?.wearStrip?.includes(4) && csNow?.outfits?.includes('boudoir4.webp') ? 'boudoir4.webp' : 'asset4.webp')
          q('.port-stage').innerHTML = `<div class="velour-glow"><img src="${queenArtSrc}" alt=""></div><div class="velour-paint stage-print queen-stage"><img src="${queenArtSrc}" alt="${name}"></div><div class="velour-haze"></div>`
          portraitEyes = window.StarBlink?.mount(q('.queen-stage img'), asset)
        } else {
          const noGl2 = typeof document !== 'undefined' && (() => {
            const p = document.createElement('canvas')
            return typeof p.getContext === 'function' && !p.getContext('webgl2')
          })()
          if (noGl2) {
            const soloFb = asset(key === 'night' ? `boudoir${id}.webp` : `asset${id}.webp`)
            q('.port-stage').innerHTML = `<div class="velour-glow"><img src="${soloFb}" alt=""></div>${backdrop(asset, id, key).replace('class="velour-paint stage-print"', `class="velour-paint stage-print has-2d-fb" style="background:url('${soloFb}') 50% 14%/cover no-repeat"`)}`
          } else {
            q('.port-stage').innerHTML = backdrop(asset, id, key)
          }
        }
      }
      q('.port-character').setAttribute('aria-label', '与' + name + '交谈')
      q('.port-copy').innerHTML = `<div class="port-job"><i class="${isUr ? 'is-ur' : ''}">${isUr ? 'UR' : 'SSR'}</i><b></b>${isUr ? fireSvg : icon(elements[id], 19)}${job}<em class="bond-tier">${bondStage(bond)}</em></div>
        <div class="az-name"><h1>${name}</h1>
        <button data-port="more" title="角色属性与闺房养成" aria-label="查看${name}的资料，好感度${bond}">Lv.${dispLv} <i></i> ${icon('heart', 15)} ${bond} ${icon('next', 13)}</button>
        ${isUr
          ? `<button data-port="queenCard" class="az-wear az-queen-card" title="欣赏焰姬 3D 珍藏签绘卡">${icon('star', 15)}珍藏卡</button>`
          : `<button data-port="rack" class="az-wear" aria-expanded="${!q('.az-rack').hidden}" title="${look.name}">${icon('coat',17)}换装</button>`}</div>`
      const crusadeHeroVideoReady = (hid) => {
        if (!csNow) return false
        if (bond >= 20) return true
        if (hid === 1) return !!(csNow.videos?.includes('v1') || csNow.cleared?.includes(3))
        if (hid === 2) return !!(csNow.videos?.includes('v2') || csNow.cleared?.includes(6))
        if (hid === 3) return !!(csNow.videos?.includes('v3') || csNow.cleared?.includes(9))
        if (hid === 4) return !!(csNow.videos?.includes('v6') || csNow.cleared?.includes(10))
        return false
      }
      if (isUr) {
        q('.az-rack').hidden = true
        const wonBoss = !!(st.viewed?.[55] || csNow?.outfits?.includes('boudoir4.webp') || crusadeHeroVideoReady(4))
        const has3dUr = !!(window.StarCrusade && Wardrobe.keys3d)
        const urTotal = has3dUr ? Wardrobe.keys3d(4).length : 2
        const urUnlocked = has3dUr
          ? Wardrobe.keys3d(4).filter((k) => Wardrobe.available3d(st, 4, k)).length
          : (wonBoss ? 2 : 1)
        const activeUr3d = has3dUr ? Wardrobe.current3d(st, 4) : null
        const activeUrInfo = activeUr3d ? Wardrobe.info3d(4, activeUr3d) : null
        const qNotes = Math.min(4, (Wardrobe.queenCount?.(st, 'royal') || 0) + (Wardrobe.queenCount?.(st, 'unveiled') || 0) + (csNow?.completedTrysts?.includes(4) ? 2 : 0))
        q('.port-start').innerHTML = window.StarCrusade
          ? `<b>女王讨伐</b><small>${crusadeProgress(st)}</small>`
          : `<b>${wonBoss ? '再战熔窟' : '赤龙讨伐'}</b><small>${wonBoss ? '黑曜熔窟 · 实战升级' : '首胜升级 · 解锁卸冠与视频'}</small>`
        q('[data-port="go"]').setAttribute('aria-label', name + ' · ' + (window.StarCrusade ? '星夜讨伐' : '赤龙讨伐'))
        q('.date-start').innerHTML = `<b>闺房侍寝</b><small>${activeUrInfo && (activeUr3d === 'bunny' || activeUr3d === 'towel') ? activeUrInfo.name : wonBoss && qNotes === 0 ? `${urUnlocked} 套盛装可赴约` : `私笺 ${qNotes}/4`}</small>`
        q('.port-night').innerHTML = window.StarCrusade
          ? `<button class="az-route az-night" data-port="fittingHero">${emblem('moon')}<span><b>3D 试衣间</b><small>360° 换装 · 留影</small></span>${arrow}</button>`
          : `<button class="az-route az-night" data-port="after">${emblem('moon')}<span><b>龙杖试炼</b><small>${st.trained?.[4] ? '试炼已首胜' : '首胜赠契约信'}</small></span>${arrow}</button>`
        q('.bliss-strip').innerHTML = `
          <button class="bliss-pill${urUnlocked === urTotal ? ' is-ready' : ''}" data-port="${has3dUr ? 'fittingHero' : 'date'}" title="切换赤龙皇装 / 赤龙寝衣 / 赤金兔女郎姿态">${icon('coat', 15)}<span>装扮 <b>${urUnlocked}/${urTotal}</b></span></button>
          <button class="bliss-pill is-ready" data-port="queenTouch" title="打开高清原画进行六部位私密触碰">${icon('eye', 15)}<span>触碰CG <b>互动</b></span></button>
          <button class="bliss-pill${wonBoss ? ' is-ready' : ' is-locked'}" data-port="video" title="${wonBoss ? '播放凯旋动态剧情短片' : '讨伐首胜解锁动态视频（支持抢先预览）'}">${filmSvg}<span>视频 <b>${wonBoss ? '可播放' : '首胜解锁'}</b></span></button>`
      } else {
        q('.port-night').innerHTML = window.StarCrusade
          ? `<button class="az-route az-night" data-port="fittingHero">${emblem('moon')}<span><b>3D 试衣间</b><small>360° 换装 · 留影</small></span>${arrow}</button>`
          : nightLink(st, id)
        const solo3dKey = (csNow?.wardrobe3d?.[id] === 'bunny' || csNow?.wardrobe3d?.[id] === 'towel') && Wardrobe.available3d?.(st, id, csNow.wardrobe3d[id]) ? csNow.wardrobe3d[id] : null
        const usingExtra3dSolo = !!(window.StarCrusade && solo3dKey)
        if (!ensemble && !usingExtra3dSolo) {
          live = window.Companion?.mount(root, { asset, id, key, name, sfx, scope: 'home', otherwise: actions.talk })
          for (const el of root.children || []) {
            if (el.classList?.contains('touch-tip')) {
              q('.port-ctrls').insertBefore(el, q('.port-zoom'))
              break
            }
          }
        }
        const has3dExt = !!(window.StarCrusade && Wardrobe.keys3d)
        const keys = has3dExt ? Wardrobe.keys3d(id) : Wardrobe.keys(id)
        const availFn = (k) => (has3dExt ? Wardrobe.available3d(st, id, k) : Wardrobe.available(st, id, k))
        const infoFn = (k) => (has3dExt ? Wardrobe.info3d(id, k) : Wardrobe.catalog[id][k])
        const picFn = (k) => (has3dExt ? Wardrobe.picture3d(asset, id, k, 'thumb') : Wardrobe.picture(asset, id, k, 'thumb'))
        const activeLookKey = usingExtra3dSolo ? solo3dKey : key
        const activeLookInfo = infoFn(activeLookKey) || look
        const unlockedSuits = keys.filter(availFn).length
        const hasVideo = !!(st.battles?.[id] || st.cinema?.includes(id) || (window.Afterhours?.keepsakes(st, id) || []).length || crusadeHeroVideoReady(id))
        q('.bliss-strip').innerHTML = `
          <button class="bliss-pill${unlockedSuits === keys.length ? ' is-ready' : ''}" data-port="rack" title="切换${name}的私密装扮">${icon('coat', 15)}<span>装扮 <b>${unlockedSuits}/${keys.length}</b></span></button>
          <button class="bliss-pill is-ready" data-port="heroArt" title="打开${name}的高清原画进行六部位触碰互动">${icon('eye', 15)}<span>触碰CG <b>6处</b></span></button>
          <button class="bliss-pill${hasVideo ? ' is-ready' : ' is-locked'}" data-port="video" title="${hasVideo ? '立即播放已解锁的动态剧情视频' : '讨伐首胜或好感满额触发动态视频（支持抢先预览）'}">${filmSvg}<span>视频 <b>${hasVideo ? '可播放' : '首胜解锁'}</b></span></button>`
        q('.attire-count').textContent = unlockedSuits + ' / ' + keys.length
        const suitLockHint = window.StarCrusade ? '通关星夜讨伐 1-1 解锁' : '紫弦主线战首胜解锁'
        q('.port-outfits').innerHTML = keys
          .map((k) => {
            const suit = infoFn(k),
              unlocked = availFn(k)
            return `<button data-dress="${k}" class="${unlocked ? '' : 'sealed'}" aria-pressed="${k === activeLookKey}" title="${unlocked ? suit.name : suitLockHint}">
           <span>${picFn(k)}</span><b>${suit.name}</b>
           ${!unlocked ? icon('lock', 16) : k === activeLookKey ? icon('check', 16) : ''}</button>`
          })
          .join('')
        const noteCount = Wardrobe.count(st, id, key)
        const trystSub = csNow && noteCount === 0 && (csNow.completedTrysts?.includes(id) || unlockedSuits === keys.length)
          ? activeLookInfo.name
          : `私笺 ${noteCount}/2`
        q('.date-start').innerHTML =
          `<b>私密侍寝</b><small>${trystSub}</small>`
        q('.port-start').innerHTML = window.StarCrusade
          ? `<b>星夜讨伐</b><small>${crusadeProgress(st)}</small>`
          : `<b>${verb(id)}</b><small>${chapter}${!st.battles?.[id] ? ' · 首胜解锁视频' : ''}</small>`
        q('[data-port="go"]').setAttribute('aria-label', name + ' · ' + (window.StarCrusade ? '星夜讨伐' : verb(id) + ' · ' + chapter))
      }
      speak()
    }
    function pick(p, zoomIn = false) {
      if (!p) return
      const changed = p !== active
      if (!changed && (!zoomIn || focused)) return
      active = p
      if (changed) line = 0
      if (zoomIn) focused = true
      if (changed && p.id <= 3) {
        st.featured = p.id
        save()
      }
      if (zoomIn) window.StarCrusade?.playLobbyVoice?.(st, asset, p.id, 'talk')
      update()
      if (zoomIn) portraitEyes?.cue(active.id)
    }
    function step(n, list = sofaOrder) {
      const idx = list.indexOf(active)
      pick(list[((idx < 0 ? 0 : idx) + n + list.length) % list.length], ensemble)
    }
    function rack(open) {
      if (active.id > 3) return
      q('.az-rack').hidden = !open
      q('.az-wear')?.setAttribute('aria-expanded', String(open))
    }
    function key(e) {
      if (e.key === 'Escape' && !document.querySelector('dialog[open]')) {
        if (!q('.az-rack').hidden) {
          rack(false)
          q('.az-wear')?.focus?.()
          return
        }
        if (ensemble && focused) {
          e.preventDefault()
          actions.unfocus()
          return
        }
      }
      if (e.target.closest?.('.star-stage,input,textarea,select') || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || e.repeat || document.querySelector('dialog[open]'))
        return
      const onRail = !!e.target.closest?.('[data-girl]')
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || (onRail && (e.key === 'ArrowUp' || e.key === 'ArrowDown'))) {
        e.preventDefault()
        const delta = e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 1
        step(delta, sofaOrder)
        if (onRail) q('[data-girl="' + active.id + '"]')?.focus?.({ preventScroll: true })
        else if (e.target.closest?.('[data-spot]')) q('[data-spot="' + active.id + '"]')?.focus?.({ preventScroll: true })
      } else if (/^[1-4]$/.test(e.key)) {
        const target = +e.key === 4 ? queen : mains[+e.key - 1]
        if (!target) return
        e.preventDefault()
        pick(target, ensemble)
        if (onRail) q('[data-girl="' + active.id + '"]')?.focus?.({ preventScroll: true })
      } else if (/^[Gg]$/.test(e.key)) {
        e.preventDefault()
        actions.viewmode()
      } else if (e.key === ' ' && !e.target.matches?.('button:focus-visible')) {
        e.preventDefault()
        actions.talk()
      } else if (/^[Cc]$/.test(e.key)) {
        e.preventDefault()
        if (active.id === 4) actions.queenCard()
        else actions.rack()
      } else if (/^[Vv]$/.test(e.key) && window.G?.heroVideo) {
        e.preventDefault()
        actions.video()
      } else if (/^[Jj]$/.test(e.key) && window.G?.logbook) {
        e.preventDefault()
        G.logbook()
      } else if (/^[Kk]$/.test(e.key) && window.G?.crusade) {
        e.preventDefault()
        G.crusade()
      }
    }
    const actions = {
      talk() {
        line++
        speak()
        live?.say(q('.port-line span').textContent)
        portraitEyes?.cue(active.id)
        if (window.StarCrusade?.playLobbyVoice) window.StarCrusade.playLobbyVoice(st, asset, active.id, 'talk')
        else sfx('page')
      },
      unfocus() {
        if (!focused) return
        focused = false
        if (!q('.az-rack').hidden) rack(false)
        update()
      },
      viewmode() {
        ensemble = !ensemble
        if (ensemble) focused = true
        if (ensemble && !q('.az-rack').hidden) rack(false)
        update()
      },
      rack() {
        if (ensemble && !focused) {
          focused = true
          update()
        }
        rack(q('.az-rack').hidden)
      },
      queenCard: () => G.card(4),
      queenTouch: () => G.art(4),
      heroArt: () => G.art(active.id),
      video: () => (G.heroVideo ? G.heroVideo(active.id) : G.art(active.id)),
      go: () => (window.StarCrusade && G.crusade ? G.crusade('stages') : active.id === 4 ? (G.queenPrep ? G.queenPrep() : G.summon()) : G.start(active.id)),
      after: () => (active.id === 4 ? G.practice(4) : G.afterhours(active.id)),
      crusade: () => (G.crusade ? G.crusade('stages') : G.frontier()),
      sea: () => (window.StarCrusade && G.crusade ? G.crusade('gallery') : G.frontier()),
      squad: () => (window.StarCrusade && G.crusade ? G.crusade('squad') : G.gallery()),
      frontier: () => (window.StarCrusade && G.crusade ? G.crusade('stages') : G.frontier()),
      date: () => (active.id === 4 ? (G.queenDate ? G.queenDate() : G.card(4)) : G.date(active.id, now())),
      zoom: () => (ensemble && G.ensembleArt ? G.ensembleArt() : G.art(active.id)),
      more: () => (window.StarCrusade && G.crusade ? G.crusade('harem', { heroId: active.id }) : G.info(active.id)),
      fitting: () => G.dressing(active.id <= 4 ? { hero: active.id } : undefined),
      fittingHero: () => G.dressing({ hero: active.id <= 4 ? active.id : 1 }),
      blade: () => G.practice(active.id),
      book: () => G.memories(active.id <= 3 ? active.id : st.featured || 1),
      cards: () => (window.StarCrusade && G.crusade ? G.crusade('gacha') : G.summon()),
      team: () => (window.StarCrusade && G.crusade ? G.crusade('harem') : G.gallery()),
    }
    root.onpointermove = (e) => {
      if (!ensemble || e.pointerType === 'touch') return
      const rect = root.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      const nx = (e.clientX - rect.left) / rect.width - 0.5
      const ny = (e.clientY - rect.top) / rect.height - 0.5
      root.style.setProperty('--px', (nx * -14).toFixed(1) + 'px')
      root.style.setProperty('--py', (ny * -8).toFixed(1) + 'px')
    }
    root.onpointerleave = () => {
      root.style.setProperty('--px', '0px')
      root.style.setProperty('--py', '0px')
    }
    root.onclick = (e) => {
      const b = e.target.closest('button')
      if (!b) {
        if (!q('.az-rack').hidden) rack(false)
        else if (ensemble && focused && !e.target.closest?.('.port-hud,.az-rack,.port-foot')) actions.unfocus()
        return
      }
      const { girl, spot, focus: focusId, dress, port } = b.dataset
      if (!dress && port !== 'rack' && !q('.az-rack').hidden) rack(false)
      if (focusId) {
        const target = sofaOrder.find((p) => p.id === Number(focusId))
        if (target) pick(target, true)
        return
      }
      if (spot) {
        const target = sofaOrder.find((p) => p.id === Number(spot))
        if (!target) return
        if (focused && target === active) return actions.talk()
        return pick(target, true)
      }
      if (girl) return pick(sofaOrder.find((p) => p.id === Number(girl)), focused)
      if (dress) {
        if (active.id > 3) return
        if ((dress === 'bunny' || dress === 'towel') && window.StarCrusade) {
          if (!Wardrobe.available3d?.(st, active.id, dress)) {
            G.wear(active.id, 'gala')
            return
          }
          G.wear(active.id, 'night')
          window.StarCrusade.setWardrobe3d?.(active.id, dress)
        } else {
          if (!G.wear(active.id, dress)) return
          window.StarCrusade?.setWardrobe3d?.(active.id, dress)
        }
        ensemble = false
        line = 0
        update()
        rack(false)
        if (e.detail === 0) q('.az-wear')?.focus?.()
      } else actions[port]?.()
    }
    let touch
    root.addEventListener('touchstart', (e) => (touch = e.touches.length === 1 && !e.target.closest('.star-stage,.port-hud,.port-side,.port-choices,nav') ? e.touches[0] : null), {
      passive: true,
    })
    root.addEventListener(
      'touchend',
      (e) => {
        if (!touch) return
        const t = e.changedTouches[0],
          dx = t.clientX - touch.clientX,
          dy = t.clientY - touch.clientY
        touch = null
        if (Math.abs(dx) > 54 && Math.abs(dx) > 1.5 * Math.abs(dy)) step(dx > 0 ? -1 : 1)
      },
      { passive: true },
    )
    document.addEventListener('keydown', key)
    update()
    return () => {
      clearTimeout(peekTimer)
      live?.dispose()
      portraitEyes?.dispose()
      document.removeEventListener('keydown', key)
    }
  }
  window.Lobby = { header, mount, backdrop, nightLink }
})()
