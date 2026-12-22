'use strict'
;(() => {
  const $ = (s) => document.querySelector(s)
  const app = $('#app'),
    bar = $('#bar'),
    panel = $('#panel'),
    asset = (n) => window.media?.[n] || 'assets/' + n
  const cast = [
    [
      1,
      '月影',
      '紫弦',
      'SSR',
      '月',
      '星月弓姬',
      '弦月穿心',
      '星月长弓',
      '瞄准弱点，蓄力射出贯穿月箭。',
      '第十三声钟',
      '今晚没有箭，我想看看，你会抱多久。',
      28,
    ],
    [
      2,
      '碧海',
      '璃歌',
      'SSR',
      '水',
      '潮汐祭司',
      '潮歌回响',
      '潮汐法杖',
      '驱动潮汐席卷敌阵，水波回流治疗同伴。',
      '退潮后的秘密',
      '今晚，让我坐在台下，听你唱一次。',
      28,
    ],
    [
      3,
      '白狐',
      '绯雪',
      'SSR',
      '风',
      '九尾灵枪',
      '千樱吹雪',
      '长柄刃枪',
      '踏风突刺，一枪贯穿整列敌人。',
      '神社的结缘签',
      '没有这根红线，你还会跟我走吗？',
      29,
    ],
    [
      4,
      '赤龙',
      '焰姬',
      'UR',
      '火',
      '赤龙女王',
      '赤龙天陨',
      '龙首权杖',
      '唤来龙火陨星，焚烧目标和周围的敌人。',
      '',
      '王冠在你那儿吗？我在夜市，先别送来。',
      30,
    ],
    [
      5,
      '绯红',
      '绛雪',
      'SR',
      '火',
      '绯焰女帝',
      '红莲焚心',
      '徒手火术',
      '掌心凝成红莲，留下火印再引爆。',
      '',
      '欠我的那支舞，留到下场雨再还。',
      29,
    ],
    [
      6,
      '紫月',
      '瑶光',
      'SR',
      '月',
      '月影魔女',
      '月蚀之镜',
      '月轮法杖',
      '展开月镜，吸收来袭的力量再反射。',
      '',
      '明晚有流星。我写错了两次，第三次才敢寄。',
      27,
    ],
    [
      7,
      '翡翠',
      '夜莺',
      'SR',
      '风',
      '翡翠影刃',
      '疾风连斩',
      '翡翠匕首',
      '瞬步近身，对受伤的敌人追加连斩。',
      '',
      '房顶有两份晚餐。我准备了梯子，放心。',
      27,
    ],
    [
      8,
      '圣辉',
      '艾琳',
      'SR',
      '光',
      '圣光骑士',
      '圣辉守誓',
      '双手大剑',
      '举剑格挡，蓄力劈下圣光重斩。',
      '',
      '你喜欢甜的吗？我学会了不把蛋糕烤焦。',
      28,
    ],
  ].map(([id, title, name, rank, element, job, skill, weapon, desc, chapter, quote, age]) => ({
    id,
    title,
    name,
    full: title + '·' + name,
    rank,
    element,
    job,
    skill,
    weapon,
    desc,
    chapter,
    quote,
    age,
  }))
  const by = (id) => cast[id - 1],
    mains = cast.slice(0, 3)
  const tones = ['', '#ddc2ff', '#8be8f4', '#ffbcd0', '#ffa892', '#ff9c97', '#dabbff', '#94f2cc', '#ffe3a0']
  const firstPages = [0, 3, 30, 36],
    venues = { 8: '镜潮灯舟', 13: '蔷薇舞厅', 18: '北塔天文台', 32: '海底剧场', 38: '夏夜祭' }
  const trophies = {
    11: '半截紫缎带',
    12: '刻字竹筷',
    16: '签名合影',
    17: '黑缎手套',
    21: '航邮信戳',
    22: '月牙坠子',
    33: '剧场票根',
    34: '盐泉珍珠',
    39: '樱花铃铛',
    40: '结缘红线',
  }
  const endings = [[], [11, 12, 16, 17, 21, 22], [33, 34], [39, 40]],
    cooperate = { 8: '同舟', 13: '错拍', 18: '双星', 32: '和声', 38: '识破' }
  const mechanics = {
    8: '替伙伴分担一次重击，伤害各减三成。',
    13: '在第三拍打断敌人的蓄力攻击。',
    18: '击破第一处弱点后，立即追射一箭。',
    32: '治疗队友，把溢出的治疗化作另一人的护盾。',
    38: '识破分身，抢先打断真身的攻击。',
  }
  const previousKey = 'starnight.scarlet.3d.v1'
  const raid = window.StarCrusade
  const key = raid ? 'starnight.scarlet.eclipse.v1' : previousKey
  const legacyKey = 'starnight.scarlet.motion.v1'
  const backupKey = key + '.before-import'
  const rescueKey = key + '.unreadable'
  const fresh = () => ({
    v: 2,
    pool: Pool.initial(),
    runs: {},
    battles: {},
    dawns: {},
    visits: {},
    trained: {},
    endings: {},
    bonds: {},
    xp: {},
    moves: {},
    viewed: {},
    branches: {},
    outfits: {},
    letters: {},
    lastNote: {},
    music: true,
    sound: { music: 0.55, effects: 0.68 },
    quiet: false,
  })
  // Exact text read/written by this page. null = no save, undefined = do not write.
  let st = fresh(), baseline, inherited, saveWarning = '', unreadable = null
  // The profile being played in preview never goes through the archive.
  // Keep the exact previous object, including unsaved progress, in memory.
  let original=null,sceneKey=''
  let legacyRaid, migrated = false
  const prior = () => (raid ? localStorage.getItem(previousKey) : null) ?? localStorage.getItem(legacyKey) ?? null
  const oldRaid = () => localStorage.getItem('starnight.scarlet.crusade.v1') ?? null
  try {
    baseline = localStorage.getItem(key) ?? null
    if (baseline === null) {
      inherited = prior()
      if (raid) legacyRaid = oldRaid()
    }
    const raw = baseline ?? inherited
    if (raw != null) {
      try {
        const saved = Archive.read(raw).state
        st = { ...st, ...saved }
      } catch {
        unreadable = raw
      }
    }
  } catch {
    baseline = undefined
    saveWarning = '无法读取本地存档。进度仅保留在本页，关闭前请从设置导出。'
  }
  if (raid) {
    if (legacyRaid && !st.crusade && unreadable === null) {
      try {
        if (JSON.parse(legacyRaid)?.v !== 1) throw Error('旧版讨伐格式异常')
        const state = {...st,crusade:raid.loadState({getItem:()=>legacyRaid})}
        Archive.pack(state)
        st = state
        migrated = true
      } catch { unreadable = legacyRaid }
    }
    st.crusade ??= raid.freshState()
    raid.bindProfile(()=>st, save)
  }
  let mode = 'home',
    r,
    dispose,
    storyRig,
    artRig,
    back,
    auto = false,
    timer,
    toastTime
  const shown = (id) => (endings[id] || []).filter((e) => st.endings[e]).length
  const xp = (id) => StarRuntime.progression.xp(st, id)
  const level = (id) => StarRuntime.progression.rank(xp(id))
  const inc = (obj, id, n) => (obj[id] = (obj[id] || 0) + n)
  const own = (id) => st.pool.owned.includes(id)
  const img = (id) => asset('asset' + id + '.webp')
  const attire = (id) => Wardrobe.current(st, id)
  const portrait = (id, key = attire(id)) =>
    id <= 3 ? Wardrobe.picture(asset, id, key) : `<img src="${img(id)}" alt="">`
  const pic = (id, size = 56, alt = by(id).name) =>
    `<img class="round-pic" style="--s:${size}px;--c:${tones[id]}" alt="${alt}" src="${img(id)}">`
  const ico = (title, id, fn, n = 20) =>
    `<button type="button" class="round" aria-label="${title}" title="${title}" onclick="${fn}">${icon(id, n)}</button>`
  const bt = (text, fn, cl = '') => `<button class="ctl ${cl}" onclick="${fn}">${text}</button>`
  const jewel = `<i class="jewel"></i>`
  const lineStar = `<span class="filigree" aria-hidden="true">${jewel}${icon('star', 14)}${jewel}</span>`
  function checkBaseline() {
    const current = localStorage.getItem(key) ?? null
    if (current === baseline && (current !== null || (prior() === inherited && (!raid || oldRaid() === legacyRaid)))) return
    baseline = undefined
    saveWarning = '其他页面已更改存档。本页暂停自动保存，请先从设置导出，再重新打开游戏。'
    throw Error(saveWarning)
  }
  function writeCurrent(text) {
    checkBaseline()
    localStorage.setItem(key, text)
    baseline = text
    saveWarning = ''
  }
  function save() {
    const action = globalThis.StarportRules?.('journey.checkpoint', {
      preview: !!original, readable: unreadable === null, baseline: baseline !== undefined,
    }) ?? (original ? 'preview' : unreadable !== null || baseline === undefined ? 'blocked' : 'write')
    if (action !== 'write') return action === 'preview'
    const previous = saveWarning
    try {
      writeCurrent(JSON.stringify(st))
      return true
    } catch {
      saveWarning ||= '存档写入失败。本页可继续游玩，关闭前请从设置导出。'
      // Reward messages may be shown in the same click. Announce the warning last.
      if (saveWarning !== previous) setTimeout(() => { if (saveWarning) toast(saveWarning) }, 0)
      return false
    }
  }
  function clearToast() {
    clearTimeout(toastTime)
    $('#toast').classList.remove('up')
    $('#toast').textContent = ''
  }
  function toast(t) {
    let b = $('#toast')
    if (panel.open && !panel.contains(b)) panel.append(b)
    else if (!panel.open) document.body.append(b)
    b.textContent = t
    b.classList.add('up')
    clearTimeout(toastTime)
    toastTime = setTimeout(clearToast, t === saveWarning ? 5500 : 2400)
  }
  function persist() {
    if (r?.viewOnly) return
    if (r) {
      st.runs[r.id] = r
      st.featured = r.id
    }
    save()
  }
  const score = window.Score?.create()
  function audioSettings() {
    score?.set({ enabled:st.music, ...st.sound })
    const video = $('video')
    if (video) {
      video.muted = !st.music
      video.volume = st.sound.effects
    }
  }
  function musicTheme(id = st.featured || 1, detail) {
    score?.scene(mode, id, detail)
  }
  function sfx(k = 'tap') {
    if (st.music) score?.play(k)
  }
  audioSettings()
  document.addEventListener('click', (e) => {
    const button = e.target.closest('button')
    if (button) sfx(button.closest('.speech') ? 'page' : 'tap')
  }, true)
  // Web Audio starts after a gesture only. Keyboard-only players can unlock it too.
  document.addEventListener('keydown', () => sfx('unlock'), { once:true })
  const canMove = () => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  let panelReturn = null
  function freeze() {
    clearTimeout(timer)
    auto = false
  }
  function close(restore = true) {
    artRig?.dispose()
    artRig=null
    if (panel.contains($('#toast'))) document.body.append($('#toast'))
    app.inert = bar.inert = false
    const wasOpen = panel.open
    if (wasOpen) panel.close()
    panel.innerHTML = ''
    const backEl = panelReturn
    panelReturn = null
    if (restore && wasOpen && backEl?.isConnected) backEl.focus?.({ preventScroll: true })
  }
  function dialog(title, content, typ = '') {
    const prev = panel.open ? panelReturn : document.activeElement
    freeze()
    close(false)
    panelReturn = prev
    panel.className = typ
    panel.innerHTML = `<section class="panel-content"><div class="panel-title"><h2>${title}</h2>${ico('关闭', 'close', 'G.close()')}</div>${content}</section>`
    app.inert = bar.inert = true
    panel.showModal()
  }
  panel.addEventListener('close', () => {
    app.inert = bar.inert = false
    const backEl = panelReturn
    panelReturn = null
    if (backEl?.isConnected) backEl.focus?.({ preventScroll: true })
  })
  panel.addEventListener('cancel', (e) => {
    e.preventDefault()
    close()
  })
  panel.onclick = (e) => {
    if (e.target === panel) close()
  }
  function nav(title, homeBack, extra = '') {
    back = homeBack
    if (mode === 'home') {
      const ledger = window.StarRuntime?.journal?.overview(st)
      bar.innerHTML = Lobby.header(st.pool.tickets, soundIcon(), ico('游戏设置', 'settings', 'G.options()'),
        asset('post.webp'), ledger, ledger?.pin ? asset('pin' + ledger.pin + '.webp') : '', !!original)
      return
    }
    bar.innerHTML = `<div class="toolbar"><div class="toolgroup">${ico('返回', 'back', 'G.back()', 22)}<h2>${title}</h2></div><div class="toolgroup">
 ${extra}<span id="audio">${soundIcon()}</span></div></div>`
  }
  function soundIcon() {
    return ico(st.music ? '关闭声音' : '打开声音', st.music ? 'sound' : 'mute', 'G.audio()')
  }
  function audioToggle() {
    st.music = !st.music
    audioSettings()
    if (st.music) sfx('magic')
    if ($('#audio')) $('#audio').innerHTML = soundIcon()
    save()
    return st.music
  }
  function screen(next, title = '', fn = home, extra = '') {
    if(next!=='tryst')dateReturn=null
    if (dispose) {
      dispose()
      dispose = null
    }
    freeze()
    close(false)
    mode = next
    score?.pause(next === 'film')
    musicTheme()
    document.body.className = 'mode-' + next
    app.className = ''
    app.innerHTML = ''
    app.scrollTop = 0
    app.style.removeProperty('--tint')
    nav(title, fn, extra)
  }
  function ext(next, title, fn, extra = '') {
    screen(next, title, fn, extra)
    let e = document.createElement('div')
    e.className = 'extension'
    app.appendChild(e)
    return e
  }
  function dressing(postcard,exit=home){
    screen('studio','3D 试衣间',()=>exit())
    dispose=Studio.mount(app,{mains,queen:by(4),asset,st,sfx,wear,home,musicTheme,postcard,toast})
  }
  function home(opts) {
    const soloHero = opts && typeof opts === 'object' ? opts.soloHero : 0
    screen('home', '', null)
    r = null
    dispose = Lobby.mount(app, {
      mains,
      queen: by(4),
      asset,
      level,
      shown,
      musicTheme,
      st,
      save,
      sfx,
      soloHero,
    })
    if (soloHero && opts?.outfitName) {
      toast(`✨ 已为${by(soloHero)?.name || '女伴'}换上「${opts.outfitName}」并展示于寝宫大厅`)
    }
  }
  function logbook(inbox = 0,resume = null) {
    r = null
    const el = ext('journal', '星港手账', () => { if (!book.back()) home() })
    const returnHere=()=>{
      const place=book.place()
      return ()=>logbook(0,place)
    }
    const book = Logbook.mount(el, {
      st, by, asset, level, save, sfx, toast, attire, music: musicTheme, inbox, resume,
      act: {
        practice: id => practice(id,returnHere()), start, night: afterhours, memory: memories,
        date: id => date(id, attire(id),null,false,{title:'回到手账',exit:returnHere()}),
        frontier: () => frontier(), atlas: () => frontier(0, 0, true),
        summon: () => summon(false, returnHere()),
      },
      enlarge(title, image, text) {
        dialog(title, `<div class="jr-display">${image}<p>${text}</p></div>`, 'jr-modal')
      },
    })
    dispose = book.dispose
  }
  function backup(name = backupKey) {
    if(original)return null
    try {
      return localStorage.getItem(name)
    } catch {
      return null
    }
  }
  function replaceProgress(next) {
    if(original)return
    const previous = st
    const full = { ...fresh(), ...next }
    if (raid) full.crusade ??= raid.freshState()
    let target = backupKey
    if (!saveWarning) {
      let before
      try {
        before = Archive.pack(previous)
      } catch {
        before = JSON.stringify(previous)
        target = rescueKey
      }
      if (unreadable !== null) {
        target = rescueKey
        before = unreadable
      }
      try {
        const text = JSON.stringify(full)
        checkBaseline()
        const old = localStorage.getItem(target)
        localStorage.setItem(target, before)
        try {
          writeCurrent(text)
        } catch (error) {
          // A larger import can exceed quota even after the backup succeeded.
          if (localStorage.getItem(target) === before) {
            if (old == null) localStorage.removeItem(target)
            else localStorage.setItem(target, old)
          }
          throw error
        }
      } catch {
        throw Error(saveWarning || '浏览器没有足够的存储空间。已保留当前进度，请先导出存档。')
      }
    } else {
      // A temporary import/reset must not overwrite the old save if quota recovers.
      baseline = undefined
    }
    unreadable = null
    st = full
    audioSettings()
    home()
    toast(saveWarning ? '已切换进度，仅保留在本页' : target === rescueKey ?
      '已切换进度，原始副本可在设置中导出' : '已切换进度，上一份已自动备份')
  }
  function options(tab = 0) {
    Preferences.mount({
      st, panel, dialog, notice: () => saveWarning, unreadable, rescue: backup(rescueKey),
      preview:mode==='home'&&window.StarPreview?showcase:null, rehearsal:!!original,compass:asset('art-compass.webp'),
      sfx, toggleSound: audioToggle, save, backup, replace:replaceProgress,
      volume(channel, amount) {
        st.sound[channel]=amount
        audioSettings()
      },
    },tab)
  }
  function showcase(){
    if(mode!=='home'||!window.StarPreview)return
    StarPreview.open({
      dialog,panel,asset,active:!!original,initial:sceneKey,hero:st.featured||1,
      actor:id=>pic(id,35,'')+by(id).name,
      launch(key,id){
        const next=fresh()
        next.music=st.music
        next.sound={...st.sound}
        next.quiet=st.quiet
        if(!StarPreview.prepare(Campaign,next,key,id))return false
        original??=st
        sceneKey=key
        st=next
        audioSettings()
        const returnHere=()=>{home();showcase()}
        if(key==='return')homeward(id*10+1,0,0,returnHere)
        else if(key==='note')date(id,'night')
        else if(key==='night')afterhours(id)
        else if(key==='film')film(id,returnHere)
        else if(key==='room')dressing(null,returnHere)
        else frontier(0,0,false,0,0,0,key)
        toast('临时试演 · 回大厅后点左上角切换或退出')
        return true
      },
      exit(){
        if(!original)return
        st=original
        original=null
        sceneKey=''
        audioSettings()
        home()
        toast(saveWarning||'已退出试演，恢复原有进度')
      },
    })
  }
  function askReset() {
    if(original)return
    dialog(
      '重新开始本版？',
      '<p>将重置本版的战役、邀约、抽卡与图鉴。' +
        (saveWarning ? '仅在本页重新开始，无法自动备份，建议先导出。' :
          unreadable !== null ? '无法读取的原始存档将另存副本，已有的正常备份不受影响。' :
          '当前进度将保留在「本地存档」的上次备份中，会覆盖更早的备份。') +
        '旧版不受影响。</p><div class="btns">' + bt('取消', 'G.options(2)') +
        bt('确认重新开始', 'G.reset()', 'gold') + '</div>',
    )
  }
  function companionRig(parent,n,active){
    const key=attire(n)
    const board=parent.querySelector('.look-art').getAttribute('viewBox').split(' ').map(Number)
    return PortraitRig.mount(parent,{asset,id:n,key,board,pose:Companion.poseFor(n,key,board),active})
  }
  function postcards(chapter=1,hero=0,stage=0){
    r=null
    st.campaign??=Campaign.initial()
    const exit=hero?()=>memories(hero):()=>frontier(0,0,false,0,stage)
    let album
    const el=ext('travel','旅途明信片',()=>{if(!album?.back())exit()})
    album=StarRuntime.travel.mount(el,{
      book:st.campaign,initial:chapter,by,icon,asset,portrait,actor:companionRig,save,sfx,toast,music:musicTheme,
      goal:Campaign.marks.goal,stageName:n=>Campaign.stages[n-1].name,
      travel:n=>frontier(0,0,false,0,n),
      shoot:site=>dressing(site,()=>postcards(site.chapter,hero,stage)),
    })
    dispose=album.dispose
  }
  function homeward(code,source=0,stage=0,returnTo) {
    r=null
    st.campaign??=Campaign.initial()
    let datebook
    const exit=returnTo||(source?()=>memories(source):()=>frontier(0,0,false,0,stage))
    const el=ext('homeward','归航邀约',()=>{if(!datebook?.back())exit()})
    datebook=StarRuntime.returning.mount(el,{
      st,book:Campaign.homeward,initial:code,asset,by,icon,portrait,save,sfx,toast,music:musicTheme,
      thumbnail:id=>Wardrobe.picture(asset,id,attire(id),'thumb'),
      actor:window.PortraitRig?companionRig:null,
      current:id=>Campaign.heroCards(id,st.campaign)[3],
      wear:(id,key)=>Campaign.equip(st,id,key),
      stageName:n=>Campaign.stages[n-1].name,
      map:id=>frontier(st.pool.owned.includes(id)&&!st.campaign.team.includes(id)?id:0),
    })
    dispose=datebook.dispose
  }
  function concert(id = 0, source = 0, stage = 0) {
    r = null
    st.campaign ??= Campaign.initial()
    const exit = source ? () => memories(source) : () => frontier(0,0,false,0,stage)
    let choir
    const el = ext('concert','双人合奏',()=>{ if(!choir?.back())exit() })
    choir = StarRuntime.chorus.mount(el, {
      id, st, C: Campaign, by, icon, asset, portrait, tones, save, sfx, toast, music:musicTheme,
      invite:(n,pair)=>date(n,attire(n),null,false,{title:'回到双人合奏',exit:()=>concert(pair,source,stage)}),
      summon: n => summon(false,()=>concert(n,source,stage)),
      map: () => frontier(0,0,false,0,stage),
      actor:companionRig,
    })
    dispose = choir.dispose
  }
  function crusade(initialTab = 'stages', bootAction = null) {
    if (!window.StarCrusade) return frontier()
    r = null
    const extra = `<button type="button" class="toptext" onclick="G.reviewConsole()">${icon('star', 15)}<span>评审台</span></button>`
    const title=original?'临时试演':'星夜讨伐'
    const el = ext('crusade',title,home,extra)
    dispose = StarCrusade.mount(el, {
      st, asset, icon, save, sfx, toast, home, initialTab, bootAction, weaponFx,
      showRates:html=>dialog('契约概率',html),
      refreshBar() { nav(title,home,extra) },
    })
  }
  function reviewConsole() {
    if (!window.StarCrusade?.openReviewConsole) return showcase()
    StarCrusade.openReviewConsole({
      preview(action) {
        close(false)
        if (!original) {
          original=st
          st=JSON.parse(JSON.stringify(original))
        }
        if (['gift-pulls','go-gallery'].includes(action) && raid.shouldBootOnboarding(st)) {
          raid.loadState().reviewUnlocked=true
        }
        if (action==='reset-ftue') {
          st={...fresh(),crusade:raid.freshState(),music:st.music,sound:{...st.sound},quiet:st.quiet}
          crusade('onboarding')
        } else if (action==='go-studio') dressing()
        else if (action==='go-gallery') crusade('gallery')
        else {
          const res=raid.applyReviewAction(action,st,raid.loadState())
          if(res) crusade(res.tab,res.bootAction)
        }
        toast('临时试演 · 回大厅点左上角退出，或刷新恢复原档')
      },
      st, dialog,
    })
  }
  function frontier(candidate, relic, atlas = false, aid = 0, origin = 0, technique, launch) {
    r = null
    const extra = window.StarCrusade ? `<button type="button" class="toptext" onclick="G.crusade('stages')">${icon('blade', 15)}<span>三人回合讨伐</span></button>` : ''
    const el = ext('frontier', '星夜远征', home, extra)
    const closeFrontier = Frontier.mount(el, {
      st, cast, by, level, asset, img, tones, sfx, save, home, gallery, toast, clearToast, candidate, relic, atlas, aid,
      cutin:id=>Wardrobe.picture(asset,id,attire(id),'cutin'),
      train: id => practice(id, 'aid'), origin, concert:(id,stage)=>concert(id,0,stage),
      technique, launch:original?launch:null,
      review:original?()=>{home();showcase()}:null,
      homeward:(code,stage)=>homeward(code,0,stage),
      privateNote:(id,stage)=>date(id,attire(id),null,false,{
        title:'查看回忆牌',exit:()=>frontier(0,0,false,0,stage,id)
      }),
      postcards:(chapter,stage)=>postcards(chapter,0,stage),
      actor: window.StarRuntime?.actor?.(asset),
      recover(checkpoint) {
        if (checkpoint) st = JSON.parse(checkpoint)
        home()
        toast('这一拍未能结算，已保留出牌前的进度')
      },
      summon: () => summon(false, frontier), options, audio: audioToggle,
      scene: detail => musicTheme(undefined, detail),
      puzzleWin(number) {
        if (!Number.isInteger(number) || number<1 || number>18) return false
        st.puzzles ??= []
        const claimed = st.puzzles.includes(number)
        const award = globalThis.StarportRules?.('journey.award',{kind:'puzzle',claimed,complete:true})
        if (claimed || award?.tickets===0) return false
        st.puzzles.push(number)
        st.pool.tickets += award?.tickets ?? 1
        save()
        return true
      },
      letters: logbook,
      win(stageId, team, decision,frames) {
        const gain=StarRuntime.progression.expedition(st, team, decision, Campaign.stages[stageId - 1].boss)
        return {...gain,homeward:Campaign.homeward.collect(st,decision,frames)}
      },
    })
    if (mode === 'frontier') dispose = closeFrontier
  }
  function afterhours(id, replay, receipt = false) {
    r = null
    const el = ext('afterhours', '夜游邀约', home)
    if (replay == null) st.featured = id
    musicTheme(id)
    dispose = Afterhours.mount(el, {
      id, replay, st, asset, by, level, save, sfx, home, toast, tones, receipt,
      coda() {
        if (st.cinema?.includes(id)) return
        st.cinema ??= []
        st.cinema.push(id)
        save()
        film(id, () => afterhours(id, null, true), true)
      },
      mainStory: () => start(id), memories: () => memories(id),
      chapterCount: () => st.campaign?.cleared || 0,
      bond: (who, n) => inc(st.bonds, who, n),
    })
  }
  function summon(mission = false, leave = home) {
    const extra = !mission && window.StarCrusade ? `<button type="button" class="toptext" onclick="G.crusade('gacha')">${icon('star', 15)}<span>二十群芳扩充池 (20人)</span></button>` : ''
    const el = ext('summon', mission ? '召唤支援' : '契约召唤', leave, extra)
    dispose = Pool.mount(el, {
      pool: st.pool,
      leave,
      asset,
      people: cast,
      xp,
      frontier,
      invite: afterhours,
      collect: id=>card(id,-1),
      edition: id=>StarRuntime.folio.collection.tier(folioEntry(by(id))),
      panelOpen: ()=>panel.open,
      lead: r?.id,
      mission,
      toast,
      sfx,
      save,
      afterDraw(result) {
        if (r && mission && result.length) {
          r.support = result[0].id === r.id ? (r.id === 1 ? 2 : 1) : result[0].id
          r.phase = 'prep'
          persist()
        }
      },
      proceed() {
        if (!r || !mission) return leave()
        prep()
      },
    })
  }
  function practice(id, from = 'home') {
    const backTo = from === 'gallery' && mode==='gallery' ? () => gallery(collectionMode) :
      typeof from==='function' ? from :
      from === 'aid' ? () => frontier(0,0,false,id) : home
    const el = ext('practice', '武器试炼', backTo)
    dispose = window.mountPractice(el, {
      id,
      asset,
      people: cast,
      sfx,
      toast,
      weaponFx,
      level,
      first: (id) => !st.trained[id],
      won(id) {
        if (!st.trained[id]) {
          const award = globalThis.StarportRules?.('journey.award',{kind:'practice',claimed:false,complete:true})
          inc(st.xp, id, award?.xp ?? 50)
          st.trained[id] = 1
          st.pool.tickets += award?.tickets ?? 1
          save()
          toast('试炼首胜　契约信 +1　经验 +50')
        }
      },
    })
  }
  let collectionMode = 0
  function folioEntry(p) {
    const id = p.id
    const cs = window.StarCrusade?.loadState?.()
    const dispLv = cs ? Math.max(level(id), window.StarCrusade.heroLevel(st, cs, id)) : level(id)
    const dispBond = cs ? Math.max(st.bonds[id] || 0, window.StarCrusade.heroBond(st, cs, id)) : st.bonds[id] || 0
    const dispOwned = cs ? window.StarCrusade.allOwnedIds(st, cs).includes(id) : own(id)
    return {
      ...p, color: tones[id], photo: img(id), steel: asset('arm' + id + '.webp'),
      equipped: dispOwned && (cs ? cs.squad.includes(id) : (st.campaign?.team || [1, 2]).includes(id)),
      owned: dispOwned, trained: !!(st.trained[id] || (cs && dispLv >= 3)), level: dispLv, partial: xp(id) % 100,
      bond: dispBond, copies: st.pool.copies[id] || 0,
      crowned: !!(st.duels?.crown.includes(id) || (cs && cs.cleared?.length >= 12)),
      look: id <= 3 ? Wardrobe.catalog[id][attire(id)].name : '',
    }
  }
  function gallery(page = 0) {
    collectionMode = page === 1 ? 1 : 0
    const extra = window.StarCrusade ? `<button type="button" class="toptext" onclick="G.crusade('harem')">${icon('heart', 15)}<span>二十群芳后宫档案 (${StarCrusade.allOwnedIds(st, StarCrusade.loadState()).length}/20)</span></button>` : ''
    screen('gallery', '伙伴图鉴', home, extra)
    app.innerHTML = StarRuntime.folio.shelf(cast.map(folioEntry), !!collectionMode, icon)
  }
  function info(id, page = 0) {
    const p = by(id)
    if (!p) return
    const talent = Campaign.tactics(st, id)
    const leaf = page === 2 && talent ? 2 : page === 1 ? 1 : 0
    const details = {
      ...folioEntry(p), busy: !!st.campaign?.battle, moves: Campaign.heroCards(id, st.campaign),
      role: Campaign.heroes[id].desc, talent, asset,
      reserve: Campaign.reserveCard(id), onReserve: st.campaign?.reserve === id,
    }
    dialog(p.full, StarRuntime.folio.profile(details, leaf, icon), 'wide fc-panel')
  }
  function equipTech(id, key) {
    st.campaign ??= Campaign.initial()
    if (!Campaign.equip(st, id, key)) return
    save()
    sfx('magic')
    info(id, 2)
    toast('已装备「' + Campaign.heroCards(id, st.campaign)[Campaign.tactics(st,id).slot].name + '」')
  }
  function weapon3d(id) {
    const p = by(id)
    if (!p) return
    const person = folioEntry(p)
    const body = StarRuntime.folio.steel(person)
    dialog('3D 专属兵装 · ' + p.weapon, `<div class="fc-enlarge" style="--c:${tones[id]}">${body}${bt('关闭鉴赏', 'G.close()', 'gold')}</div>`, 'wide fc-panel')
    artRig = Studio.armory(panel.querySelector('.fc-enlarge'), id)
  }
  function card(id, page = 0) {
    const p = by(id)
    if (!p) return
    const person=folioEntry(p)
    if (page===1) {
      const body = StarRuntime.folio.steel(person)
      dialog(p.weapon, `<div class="fc-enlarge" style="--c:${tones[id]}">${body}${bt('返回详情', `G.info(${id},1)`)}</div>`, 'wide fc-panel')
      artRig = Studio.armory(panel.querySelector('.fc-enlarge'),id)
      return
    }
    const { collection }=StarRuntime.folio
    dialog('珍藏卡 · '+p.name,collection.render(person,asset,page),'wide tc-panel')
    artRig=collection.mount(panel.querySelector('.tc-album'),person,sfx)
  }
  const queenTouches = [
    ['龙角根', ['唔……角根太敏感了，别用指腹蹭那儿，腿都要软了……', '胆子真大，敢摸赤龙的角……今晚不把你榨干可不算完。']],
    ['绯红唇瓣', ['杯口还留着红酒，想尝？自己凑上来用嘴取。', '别只碰一下就逃……张嘴，本王教你什么叫真正的深吻。']],
    ['锁骨酒痕', ['酒滴滑下去了……还不快低头替本王舔干净？', '呼吸这么烫，贴在锁骨上痒得很……再往下一点呢？']],
    ['镂空胸衣', ['眼睛都看直了？这枚黑金暗扣紧得很，替本王解开试试。', '掌心这么热……隔着黑纱怎么够，今晚只准你一个人碰。']],
    ['细腰披风', ['披风早滑下来了，不用替我拢……抱紧些，贴着本王的腰。', '手往哪儿滑呢？再往下半寸，今夜这扇寝宫门你可就出不去了。']],
    ['黑丝腿环', ['蕾丝边勒得有点紧……过来，替本王一寸寸褪下来？', '喜欢本王这双黑丝长腿？乖乖坐好，今晚缠在你腰上不放。']],
  ]
  let queenTouchTurn = 0
  function queenArt() {
    let stripped = !!(window.StarCrusade?.loadState?.()?.outfits?.includes('boudoir4.webp'))
    dialog(
      '赤龙·焰姬 · 绯纱侍寝原画',
      `<div class="art-frame queen-art-frame"><div class="queen-art-stage" style="position:relative"><img class="queen-art-img" src="${asset(stripped ? 'boudoir4.webp' : 'asset4.webp')}" alt="赤龙·焰姬"></div><div class="touch-quote spoken" id="queen-quote">轻触下方敏感部位，倾听女王的寝宫私语</div><div class="touch-menu queen-touch-bar">${queenTouches.map(([part], i) => `<button data-qzone="${i}">${part}</button>`).join('')}<button data-qstrip="1">👗 切换龙榻褪衣CG</button><button onclick="G.close();G.crusade('harem',{heroId:4,fullscreen:true})">🔍 全屏烛光直触</button></div></div>`,
      'velour-art queen-art-modal',
    )
    artRig = window.StarBlink?.mount(panel.querySelector('.queen-art-img'), asset)
    const box = panel.querySelector('.queen-art-frame')
    if (box)
      box.onclick = (e) => {
        if (e.target.closest('[data-qstrip]')) {
          stripped = !stripped
          const imgEl = panel.querySelector('.queen-art-img')
          if (imgEl) imgEl.src = asset(stripped ? 'boudoir4.webp' : 'asset4.webp')
          window.StarCrusade?.playLobbyVoice?.(st, asset, 4, 5)
          return
        }
        const b = e.target.closest('[data-qzone]')
        if (!b) return
        const idx = Number(b.dataset.qzone)
        const [part, lines] = queenTouches[idx] || []
        if (!lines) return
        const text = lines[queenTouchTurn++ % lines.length]
        const qEl = panel.querySelector('#queen-quote')
        if (qEl) qEl.textContent = `【触碰${part}】「${text}」`
        artRig?.cue?.(4)
        panel.querySelector('.queen-art-stage')?.animate?.([{ transform: 'scale(1.025)' }, { transform: 'scale(1)' }], { duration: 360 })
        sfx(idx === 0 || idx === 3 ? 'magic' : 'page')
        window.StarCrusade?.playLobbyVoice?.(st, asset, 4, idx)
      }
  }
  function art(id, key = attire(id)) {
    if (id === 4) return queenArt()
    if (id > 3) return card(id)
    if (!Wardrobe.available(st, id, key)) return
    const suit = Wardrobe.catalog[id][key]
    dialog(
      by(id).name + ' · ' + suit.name,
      `<div class="art-frame"><div class="live-enlarge">${Wardrobe.picture(asset, id, key, 'full')}</div></div>`,
      'velour-art',
    )
    artRig=window.Companion?.mount(panel.querySelector('.art-frame'),{asset,id,key,name:by(id).name,sfx,scope:'art'})
  }
  function ensembleArt() {
    const stars = [by(4), ...mains]
    dialog(
      '绯月良宵 · 星夜群芳',
      `<div class="art-frame ens-art-frame"><img class="ens-art-img" src="${asset('palace.webp')}" alt="星夜群芳：紫弦、焰姬、璃歌、绯雪"><div class="touch-quote spoken">「赤龙卸冠，星弦低语，潮歌微醺，白狐系铃——这一夜的露台软榻，只为你一人留座。」</div><div class="touch-menu ens-art-cast">${stars.map((p) => `<button onclick="G.art(${p.id})">${p.rank} · ${p.full}</button>`).join('')}</div></div>`,
      'velour-art ens-art-modal',
    )
    artRig = window.StarBlink?.mount(panel.querySelector('.ens-art-img'), asset, true)
  }
  function wear(id, look) {
    if (!Wardrobe.available(st, id, look)) {
      if (id === 1 && look === 'gala') {
        if (window.StarCrusade) {
          dialog(
            '星夜礼赞',
            `<p>率领后宫通关「星夜讨伐」首关 1-1，即可为紫弦解锁晚礼服「星夜礼赞」及蔷薇舞厅私密侍寝。</p><div class="btns">${bt('稍后再说', 'G.close()')}${bt('前往星夜讨伐', "G.close();G.crusade('stages')", 'gold')}</div>`,
          )
        } else {
          dialog(
            '星夜礼赞',
            `<p>与紫弦完成「第十三声钟」的首场战斗，解锁「星夜礼赞」，即可赴约收集蔷薇舞厅的两封私笺。</p><div class="btns">${bt('稍后再说', 'G.close()')}${bt('进入紫弦主线', 'G.start(1)', 'gold')}</div>`,
          )
        }
      }
      return false
    }
    st.outfits[id] = look
    st.featured = id
    save()
    sfx('magic')
    return true
  }
  function closet(id) {
    st.featured = id
    save()
    home()
  }
  // Kept only while this invitation is on screen, never serialised.
  let dateReturn=null
  function cardDate(id) {
    const shelf=mode==='gallery'
    date(id,attire(id),null,false,{title:'查看回忆牌',exit(){
      if(shelf)gallery(collectionMode)
      else home()
      info(id,2)
    }})
  }
  function date(id, look, route = null, fromMemo = false, origin=dateReturn) {
    if (!Wardrobe.available(st, id, look)) return
    dateReturn=fromMemo?null:origin
    const suit = Wardrobe.catalog[id][look],
      p = by(id)
    const chosen = suit.choices[route]
    const stamp = Wardrobe.slug(id, look, route)
    const decision = globalThis.StarportRules?.('story.date', {
      replay: fromMemo, known: !!st.letters[stamp], choice: !!chosen,
    })
    if (decision ? !decision.allowed : fromMemo && !st.letters[stamp]) return
    if (!fromMemo) {
      st.featured = id
      st.outfits[id] = look
    }
    const first = decision ? decision.bond > 0 : !!chosen && !st.letters[stamp]
    if (chosen && !fromMemo) {
      if (first) {
        st.letters[stamp] = true
        inc(st.bonds, id, decision?.bond ?? 3)
      }
      st.lastNote[id] = { look, route }
    }
    if (!fromMemo) save()
    screen(
      'tryst',
      fromMemo ? '私笺回看' : '私密邀约',
      fromMemo ? () => memories(id) : dateReturn?.exit||home,
      `<button class="toptext" aria-label="欣赏原画" onclick="G.art(${id},'${look}')">${icon('eye', 17)}<span>原画</span></button>`,
    )
    musicTheme(id)
    const answers = suit.choices
      .map(([action], i) => {
        const got = st.letters[Wardrobe.slug(id, look, i)]
        return `<button class="tryst-answer" onclick="G.date(${id},'${look}',${i})"><i>0${i + 1}</i><span>${action}</span>${icon(got ? 'check' : 'next', 19)}</button>`
      })
      .join('')
    const after = chosen
      ? `<div class="tryst-keepsake">
      <small>${icon('date', 18)} ${first ? '获得私笺' : '已收录'} · ${chosen[3]} ${first ? '<strong>好感 +3</strong>' : ''}</small>
      <p>${chosen[4]}</p>
      </div>
      <div class="tryst-buttons">${bt(fromMemo ? '回忆长廊' : '换个回答', fromMemo ? `G.memories(${id})` : `G.date(${id},'${look}')`)}
      ${dateReturn ? bt(dateReturn.title,'G.back()','gold') :
        bt(fromMemo ? '重赴此约' : st.runs[id] && st.runs[id].phase !== 'end' ? '继续主线' : '主线邀约', fromMemo ? `G.date(${id},'${look}')` : `G.start(${id})`, 'gold')}</div>`
      : ''
    app.innerHTML = `<div class="tryst" data-scene="${id}" data-look="${look}">
    ${Lobby.backdrop(asset, id, look)}
    <section class="tryst-side">
      <div class="tryst-meta">${icon('pin', 17)}${suit.location}<i></i>${suit.name}</div>
      <h1>${suit.title}</h1>
      ${chosen ? `<div class="tryst-action">你 · ${chosen[0]}</div>` : ''}
      <p class="tryst-scene">${chosen ? chosen[1] : suit.scene}</p>
      <div class="tryst-voice"><h2>${p.name}</h2><p>${chosen ? chosen[2] : suit.question}</p></div>
      ${chosen ? after : `<div class="tryst-responses">${answers}</div>`}
    </section></div>`
    const live = window.Companion?.mount(app.querySelector('.tryst'), {
      asset, id, key: look, name: p.name, sfx, scope: 'tryst',
    })
    live?.say(chosen ? chosen[2] : suit.question)
    dispose = () => live?.dispose()
    if (first) sfx('magic')
  }
  let queenSupport = 1,
    queenLoot = '锁',
    queenFresh = false
  function queenDate(look = st.viewed?.[55] ? 'unveiled' : 'royal', route = null) {
    const suites = Wardrobe.queen
    if (!suites) return card(4)
    if (look === 'unveiled' && !st.viewed?.[55]) {
      dialog(
        '卸冠锁腕 · 深宵侍寝',
        `<p>与 UR 赤龙·焰姬赢下「赤龙讨伐 · 黑曜熔窟」首战，夺取黑金龙纹链并提升等级后，即可解锁她的「卸冠锁腕」深度侍寝剧情与凯旋动态视频节点。</p><div class="btns">${bt('先试赤龙寝衣', "G.close();G.queenDate('royal')")}${bt('立即前往赤龙讨伐', 'G.queenPrep()', 'gold')}</div>`,
      )
      return
    }
    const key = suites[look] ? look : 'royal'
    const suit = suites[key],
      p = by(4),
      chosen = route != null ? suit.choices[route] : null
    const flagId = chosen ? chosen[5] : 0
    const first = !!(flagId && !st.viewed?.[flagId])
    if (first) {
      st.viewed[flagId] = true
      inc(st.bonds, 4, 4)
      inc(st.xp, 4, 35)
      save()
      sfx('magic')
    }
    const unlockedUnveiled = !!st.viewed?.[55]
    screen(
      'tryst',
      '女王侍寝 · 私密邀约',
      home,
      `<button class="toptext" aria-label="欣赏原画" onclick="G.art(4)">${icon('eye', 17)}<span>触碰原画</span></button>`,
    )
    musicTheme(1)
    const lookTabs = `<div class="queen-tryst-tabs">${['royal', 'unveiled']
      .map((k) => {
        const s = suites[k],
          ok = k === 'royal' || unlockedUnveiled
        return `<button class="queen-suit-pill${k === key ? ' is-on' : ''}${ok ? '' : ' is-locked'}" onclick="G.queenDate('${k}')">${ok ? icon('heart', 14) : icon('lock', 14)}<span>${s.name} · ${Wardrobe.queenCount(st, k)}/2</span></button>`
      })
      .join('')}</div>`
    const answers = suit.choices
      .map(([action, , , , , fid], i) => {
        const got = !!st.viewed?.[fid]
        return `<button class="tryst-answer" onclick="G.queenDate('${key}',${i})"><i>0${i + 1}</i><span>${action}</span>${icon(got ? 'check' : 'next', 19)}</button>`
      })
      .join('')
    const otherKey = key === 'royal' ? 'unveiled' : 'royal'
    const after = chosen
      ? `<div class="tryst-keepsake">
      <small>${icon('date', 18)} ${first ? '收录闺房私笺' : '已收录'} · ${chosen[3]} ${first ? '<strong>好感 +4 · 经验 +35</strong>' : ''}</small>
      <p>${chosen[4]}</p>
      </div>
      <div class="tryst-buttons">${bt('换个挑逗方式', `G.queenDate('${key}')`)}
      ${unlockedUnveiled ? bt('切换「' + suites[otherKey].name + '」', `G.queenDate('${otherKey}')`, 'gold') : bt('赤龙讨伐 · 解锁卸冠锁腕', 'G.queenPrep()', 'gold')}</div>`
      : ''
    app.innerHTML = `<div class="tryst queen-tryst" data-scene="4" data-look="${key}">
      <div class="velour-glow"><img src="${asset('asset4.webp')}" alt=""></div>
      <div class="velour-paint stage-print queen-stage"><img src="${asset('asset4.webp')}" alt="${p.name}"></div>
      <div class="velour-haze"></div>
      <section class="tryst-side">
        <div class="tryst-meta">${icon('pin', 17)}${suit.location}<i></i>UR · ${suit.name}</div>
        ${lookTabs}
        <h1>${suit.title}</h1>
        ${chosen ? `<div class="tryst-action">你 · ${chosen[0]}</div>` : ''}
        <p class="tryst-scene">${chosen ? chosen[1] : suit.scene}</p>
        <div class="tryst-voice"><h2>${p.name}</h2><p>${chosen ? chosen[2] : suit.question}</p></div>
        ${chosen ? after : `<div class="tryst-responses">${answers}</div>`}
      </section></div>`
    dispose = window.StarBlink?.mount(app.querySelector('.queen-stage img'), asset)?.dispose
  }
  function queenPrep(supportId) {
    const candidates = st.pool.owned.filter((i) => i !== 4)
    if (supportId && candidates.includes(supportId)) queenSupport = supportId
    else if (!candidates.includes(queenSupport)) queenSupport = candidates[0] || 1
    screen('prep', '赤龙讨伐 · 出战编队', home)
    const p = by(4),
      h = by(queenSupport)
    app.innerHTML = `<div class="duo"><div class="duoFocus"><img src="${img(4)}" alt="${p.name}"></div><div class="brief">
 <div class="kicker">${icon('blade', 20)} 黑曜熔窟　／　女王讨伐战</div>
 <h1>烬铠孽龙</h1>
 <p>盘踞熔窟的孽龙披着黑金锁链与温火晶重甲。与焰姬并肩击碎部位夺取寝宫战利品，首胜直升等级并解锁「卸冠锁腕」深宵侍寝与凯旋动态视频！</p>
 <div class="battlelead">${pic(4, 48)}<div><b>UR ${p.name}　Lv.${level(4)}</b><small>${p.weapon}　/　${p.skill}</small></div></div>
 <h4>选择同行支援伙伴</h4>
 <div class="friends">${candidates.map((u) => `<button title="${by(u).name}" aria-label="支援 ${by(u).name}" class="${queenSupport === u ? 'picked' : ''}" onclick="G.queenPrep(${u})">${pic(u, 46)}</button>`).join('')}</div>
 <p class="supportdesc">${h.name} · ${h.weapon}　${window.supportTips[h.id]}</p>
 <div class="btns">${bt(icon('blade') + '开始回合讨伐', 'G.queenFight()', 'gold')}${bt('龙火技能预演', 'weaponFx(4,innerWidth*.32,innerHeight*.43)')}</div>
 </div></div>`
  }
  function queenFilm(after = home) {
    const title = '赤龙·焰姬 · 凯旋侍寝动态短片'
    const src = asset('story0.mp4')
    screen('film', title, after)
    app.innerHTML = `<video playsinline ${st.music ? '' : 'muted'} aria-label="${title}" src="${src}"></video><div class="filmActs">${bt('跳过短片' + icon('more'), 'G.back()')}</div>`
    const v = $('video')
    v.volume = st.sound.effects
    let playing = true
    const change = () => {
      if (!playing || mode !== 'film') return
      playing = false
      after()
    }
    v.onended = change
    v.onerror = change
    v.play().catch(() => {
      if (playing) v.controls = true
    })
    dispose = () => {
      playing = false
      v.onended = v.onerror = null
      v.pause()
    }
  }
  function queenRewards() {
    screen('reward', '讨伐凯旋 · 寝宫战利', home)
    const item = queenLoot === '锁' ? '黑金龙纹链' : '赤龙温火晶'
    app.innerHTML = `<div class="mid"><section class="report"><div class="kicker">${lineStar}　赤龙凯旋　${lineStar}</div>
 <h1>${item}</h1><p>${queenLoot === '锁' ? '焰姬把温热的金链绕在指尖，眼尾泛着微醺潮红：「回寝宫吧……今晚这根链子归你管。」' : '滚烫的龙火晶映红了她的锁骨与胸口：「仗打痛快了……今晚轮到你在榻上伺候本王了。」'}</p>
 <div class="lineup">${[4, queenSupport].map((n, j) => `<div>${pic(n, 54)}<b>${by(n).name} · Lv.${level(n)}</b>${queenFresh ? `<small>经验 +${j ? 50 : 100}</small>` : ''}</div>`).join('')}</div>
 <p class="drop">${queenFresh ? '契约信 +4　好感 +6　已解锁私密侍寝「卸冠锁腕」与动态视频节点' : '复战凯旋　·　「卸冠锁腕」侍寝与动态短片已解锁'}</p>
 <div class="btns">${bt(icon('heart') + '进入卸冠侍寝', "G.queenDate('unveiled')", 'gold')}${bt('回看动态短片', 'G.queenFilm(G.queenRewards)')}${bt('返回寝宫大厅', 'G.home()')}</div></section></div>`
  }
  function queenFight() {
    const el = ext('battle', '黑曜熔窟', () => queenPrep())
    dispose = window.mountBattle(el, {
      id: 4,
      asset,
      support: by(queenSupport),
      power: Math.min(10, (level(4) - 1) * 2 + (level(queenSupport) - 1)),
      toast,
      sfx,
      weaponFx,
      settle(result) {
        queenLoot = result?.core || '锁'
        queenFresh = !st.viewed?.[55]
        if (queenFresh) {
          st.viewed[55] = true
          st.pool.tickets += 4
          inc(st.xp, 4, 100)
          inc(st.xp, queenSupport, 50)
          inc(st.bonds, 4, 6)
          save()
        }
      },
      done() {
        if (queenFresh) queenFilm(queenRewards)
        else queenRewards()
      },
    })
  }
  function heroVideo(id, forcePreview = false) {
    const p = by(id)
    if (!p) return
    const cs = window.StarCrusade?.loadState?.()
    const csBond = cs ? window.StarCrusade.heroBond(st, cs, id) : 0
    if (id === 4) {
      const unlocked4 = !!(st.viewed?.[55] || forcePreview || csBond >= 20 || cs?.videos?.includes('v6') || cs?.cleared?.includes(10))
      if (unlocked4) return queenFilm(home)
      const cta4 = window.StarCrusade
        ? bt('前往星夜讨伐解锁', "G.close();G.crusade('stages')", 'gold')
        : bt('前往赤龙讨伐解锁', 'G.close();G.queenPrep()', 'gold')
      dialog(
        '剧情视频节点 · 赤龙·焰姬',
        `<p>随战斗进度触发的动态视频节点：通关 <b>UR 赤龙·焰姬</b> 讨伐节点或将好感升至 ♥20，即可解锁「卸冠锁腕」深宵侍寝与凯旋动态视频。</p><div class="btns">${bt('抢先预览视频', 'G.close();G.heroVideo(4,true)')}${cta4}</div>`,
      )
      return
    }
    const crusadeUnlocked = !!(
      cs &&
      (csBond >= 20 ||
        (id === 1 && (cs.videos?.includes('v1') || cs.cleared?.includes(3))) ||
        (id === 2 && (cs.videos?.includes('v2') || cs.cleared?.includes(6))) ||
        (id === 3 && (cs.videos?.includes('v3') || cs.cleared?.includes(9))))
    )
    const hasCoda = st.cinema?.includes(id) || (window.Afterhours?.keepsakes(st, id) || []).length > 0
    const hasBattle = !!(st.battles?.[id] || crusadeUnlocked)
    if (forcePreview) return film(id, home, forcePreview === 'night')
    if (hasCoda && hasBattle) {
      dialog(
        '剧情视频节点 · ' + p.name,
        `<p>${p.name} 的两段动态剧情视频均已解锁，选择要回看的节点：</p><div class="btns">${bt('🎬 讨伐战后短片', `G.close();G.heroVideo(${id},true)`)}${bt('🎬 深夜终章视频', `G.close();G.heroVideo(${id},'night')`, 'gold')}</div>`,
      )
      return
    }
    if (hasCoda) return film(id, home, true)
    if (hasBattle) return film(id, home, false)
    const ctaHero = window.StarCrusade
      ? bt('前往星夜讨伐解锁', "G.close();G.crusade('stages')", 'gold')
      : bt('前往讨伐战解锁', `G.close();G.start(${id})`, 'gold')
    dialog(
      '剧情视频节点 · ' + p.name,
      `<p>随进度触发动态视频：推进讨伐主线首领战或提升 <b>${p.name}</b> 的闺房好感，即可解锁专属动态剧情短片。</p><div class="btns">${bt('抢先预览短片', `G.close();G.heroVideo(${id},true)`)}${ctaHero}</div>`,
    )
  }
  function letterBook(id) {
    const personal = Wardrobe.keys(id)
      .map((key) => {
        const item = Wardrobe.catalog[id][key]
        const unlocked = Wardrobe.available(st, id, key)
        const messages = item.choices
          .map((choice, i) =>
            st.letters[Wardrobe.slug(id, key, i)]
              ? `<button onclick="G.date(${id},'${key}',${i},true)">${icon('date', 16)}${choice[3]}</button>`
              : `<button disabled>${icon('lock', 15)}待收录</button>`,
          )
          .join('')
        return `<div class="letter-row"><button class="letter-jump" onclick="${unlocked ? `G.date(${id},'${key}')` : `G.wear(${id},'${key}')`}">
      ${Wardrobe.picture(asset, id, key, 'thumb')}<span>${item.name}<small>${unlocked ? item.location : '紫弦首胜解锁'}</small></span>${icon('next', 16)}</button><div>${messages}</div></div>`
      })
      .join('')
    return `<article class="letter-book"><h3>${icon('heart', 17)} 两人的私笺 <small>${Wardrobe.keys(id).reduce((total, key) => total + Wardrobe.count(st, id, key), 0)} / ${Wardrobe.keys(id).length * 2}</small></h3>${personal}</article>`
  }

  // Parallel campaign slots. A node stores its battle flags, so a revisit never mixes two nights.
  const clone = (x) => JSON.parse(JSON.stringify(x))
  function start(id) {
    r = st.runs[id]
    if (r && r.phase === 'end') return restart(id)
    if (r) return resume()
    restart(id)
  }
  function restart(id) {
    r = {
      id,
      page: firstPages[id],
      pos: 0,
      phase: 'read',
      flags: {},
      picked: {},
      history: [],
      support: 0,
      venue: 0,
      last: 0,
    }
    visit(firstPages[id])
  }
  function resume() {
    switch (r.phase) {
      case 'prep':
        return prep()
      case 'battle':
        return fight()
      case 'reward':
        return rewards()
      case 'assist':
        return assist()
      case 'end':
        return summary()
      default:
        showReader()
    }
  }
  function visit(page, review = false) {
    const next = globalThis.StarportRules?.('story.visit', {
      page: +page, is_venue: !!venues[page], is_ending: !!trophies[page],
      last: r.last, venue: r.venue, quiet: st.quiet, note: st.lastNote[r.id], heard: r.heard,
    })
    r.page = +page
    r.pos = 0
    r.phase = 'read'
    if (next) {
      r.venue = next.venue
      r.last = next.last
      if (next.ending) r.flags.e = next.ending
    } else {
      if (venues[page]) r.venue = +page
      if (trophies[page]) r.last = +page
      if ([24, 25].includes(+page)) r.last = 22
      if ([8, 13, 18, 32, 38, 7].includes(+page)) r.last = 0
      if (+page === 7) r.venue = 0
      if (page === 35 || page === 41) r.flags.e = { 33: '舞台', 34: '盐泉', 39: '烟花', 40: '月见' }[r.last]
    }
    if (!review) {
      // Bind the callback to this visit. Rewinding must not change historical dialogue.
      r.echo = null
      if (next) {
        if (next.echo) {
          r.echo = next.echo
          r.heard = clone(next.echo)
        }
      } else if ([3, 30, 36, 7, 32, 38].includes(+page) && !st.quiet) {
        const note = st.lastNote[r.id]
        if (note && (note.look !== r.heard?.look || note.route !== r.heard?.route)) {
          r.echo = clone(note)
          r.heard = clone(note)
        }
      }
      if (page === 35 || page === 41) r.lastActions = clone(r.picked)
      r.picked = {}
      if (!r.viewOnly) st.visits[page] = {
        id: r.id,
        echo: r.echo,
        heard: r.heard,
        flags: clone(r.flags),
        venue: r.venue,
        support: r.support,
        last: r.last,
      }
    }
    persist()
    showReader()
  }
  function rewind(page, atChoice = false) {
    const old = st.visits[page]
    if (!old) return
    r = { ...clone(old), page: +page, phase: 'read', history: [], pos: 0, picked: {}, replay: true }
    if (atChoice) {
      const list = lineList(),
        pt = list.findIndex((q) => q.prompt)
      r.pos = pt < 0 ? list.length - 1 : pt
    }
    persist()
    showReader()
  }
  function prep() {
    if (!st.pool.draws && st.pool.tickets > 0) {
      r.phase = 'prep'
      persist()
      return summon(true)
    }
    const id = r.id,
      candidates = st.pool.owned.filter((i) => i !== id)
    if (!candidates.includes(r.support)) r.support = st.pool.history.find((u) => u.id !== id)?.id || candidates[0]
    r.phase = 'prep'
    persist()
    screen('prep', '出战编队', home)
    const p = by(id),
      h = by(r.support)
    app.innerHTML = `<div class="duo"><div class="duoFocus"><img src="${img(id)}" alt="${p.name}"></div><div class="brief">
 <div class="kicker">${icon('blade', 20)} ${['', '星港防波堤', '回音礁', '千灯鸟居'][id]}　／　讨伐</div>
 <h1>${['', '窃声鳐', '回声蚌', '千灯纸狐'][id]}</h1>
 <p>${['', '它缠住了灯船，吞掉了乐曲。只够射一箭，先救哪边？', '三只巨蚌挡住退潮的海水。别只听歌声，留意它们在水里的倒影。', '它复制了一只一模一样的白狐。观察铃铛亮起的顺序，别让她们骗了你。'][id]}</p>
 <div class="battlelead">${pic(id, 48)}<div><b>${p.name}　Lv.${level(id)}</b><small>${p.weapon}　/　${p.skill}</small></div></div>
 <h4>选择支援伙伴</h4>
 <div class="friends">${candidates.map((u) => `<button title="${by(u).name}" aria-label="支援 ${by(u).name}" class="${r.support === u ? 'picked' : ''}" onclick="G.partner(${u})">${pic(u, 46)}</button>`).join('')}</div>
 <p class="supportdesc">${h.name} · ${h.weapon}　${window.supportTips[h.id]}</p>
 <div class="btns">${bt(icon('blade') + '开始战斗', 'G.fight()', 'gold')}${bt('武器预演', 'G.preview()')}</div>
 </div></div>`
  }
  function fight() {
    r.phase = 'battle'
    persist()
    const id = r.id,
      el = ext('battle', ['', '星港防波堤', '回音礁', '千灯鸟居'][id], () => r.phase==='reward' ? showVictory() : prep())
    dispose = window.mountBattle(el, {
      id,
      asset,
      support: by(r.support),
      power: Math.min(10, (level(id) - 1) * 2 + (level(r.support) - 1)),
      toast,
      sfx,
      weaponFx,
      settle: settleVictory,
      done: showVictory,
    })
  }
  function settleVictory(result) {
    if (mode !== 'battle' || r.phase !== 'battle') return
    const id = r.id
    r.flags = { ...result }
    r.phase = 'reward'
    const award = globalThis.StarportRules?.('story.win', { won: !!st.battles[id] })
    r.fresh = award ? !!award.tickets : !st.battles[id]
    if (r.fresh) {
      st.battles[id] = true
      st.pool.tickets += award?.tickets ?? 4
      inc(st.xp, id, award?.xp ?? 100)
      inc(st.xp, r.support, award?.support ?? 50)
      inc(st.bonds, id, award?.bond ?? 5)
      // The gala outfit unlocks here. Keep the player's chosen outfit equipped.
    }
    persist()
  }
  function showVictory() {
    if (mode !== 'battle' || r.phase !== 'reward') return
    if (r.fresh) film(r.id, rewards)
    else rewards()
  }
  function film(id, after, night = false) {
    const title = night ? by(id).name + ' · 夜游尾声' : '战后短片'
    const src = asset(night ? 'after' + id + '.mp4' : 'story' + (id - 1) + '.mp4')
    screen('film', night ? title : by(id).chapter, after)
    app.innerHTML = `<video playsinline ${st.music ? '' : 'muted'} aria-label="${title}" src="${src}"></video><div class="filmActs">${bt('跳过短片' + icon('more'), 'G.back()')}</div>`
    const v = $('video')
    v.volume = st.sound.effects
    let playing = true
    const change = () => {
      if (!playing || mode !== 'film') return
      playing = false
      after()
    }
    v.onended = change
    v.onerror = change
    v.play().catch(() => {
      if (playing) v.controls = true
    })
    dispose = () => {
      playing = false
      v.onended = v.onerror = null
      v.pause()
    }
  }
  function rewards() {
    const id = r.id
    screen('reward', '战后手记', home)
    const name =
      id === 1
        ? r.flags.item === '灯'
          ? '琥珀灯'
          : '八音簧'
        : id === 2
          ? r.flags.shell + '贝壳'
          : r.flags.rope === '连'
            ? '结缘长线'
            : '两截红线'
    app.innerHTML = `<div class="mid"><section class="report"><div class="kicker">${lineStar}　战斗胜利　${lineStar}</div>
 <h1>${name}</h1><p>${id === 1 ? '她把它小心地收了起来。今晚，你们会用到它。' : id === 2 ? (r.flags.protect === '护她' ? '璃歌毫发无伤，老钢琴只剩三个音。' : '钢琴完好，璃歌把湿透的披肩丢给你。') : r.flags.first === '右' ? '你识破了纸狐，绯雪送给你一副面具。' : '护符烧掉了，绯雪替你画了两道胡须。'}</p>
 <div class="lineup">${[id, r.support].map((n, j) => `<div>${pic(n, 54)}<b>${by(n).name} · Lv.${level(n)}</b>${r.fresh ? `<small>经验 +${j ? 50 : 100}</small>` : ''}</div>`).join('')}</div>
 <p class="drop">${r.fresh ? '契约信 +4　好感 +5　' + (id === 1 ? '礼裙「星夜礼赞」' : '战后短片已收藏') : '回看剧情　·　首胜奖励已领取'}</p>
 <div class="btns">${bt(icon('date') + '前往约会', 'G.afterWin()', 'gold')}${bt('回看短片', `G.film(${id})`)}${bt('换装', `G.closet(${id})`)}</div></section></div>`
  }
  function afterWin() {
    const page = globalThis.StarportRules?.('story.return', { id: r.id, item: r.flags.item })
    visit(page ?? (r.id === 1 ? (r.flags.item === '灯' ? 5 : 6) : r.id === 2 ? 32 : 38))
  }
  const forkLabels = {
    14: ['带她旋开半圈', '停步，替她挡住酒盘'],
    15: ['按约定退一步', '在她手心敲两下'],
    23: ['亲吻她', '把主动权交给她'],
    34: ['轻轻爱抚她', '用浴巾裹住彼此'],
    40: ['「想听你直说。」', '「再多亲一会儿。」'],
  }
  const flagKeys = new Set(['灯', '曲', '蓝', '白', '护琴', '护她', '断', '连', '舞台', '盐泉', '烟花', '月见'])
  const masks = [
    '绯雪扶正了你脸上那副狐狸面具。「别摘。挺衬你那双贼眼。」',
    '她用摊主的炭笔在你脸上添了两道胡须。「这次咱们可算是一对了。」',
  ]
  const softLines = {
    11: { 3: '*水光在帘外摇晃。你们在船上相拥，谁也没提起回家的事。', 4:'', 5:'', 6:'', 7:'' },
    17: { 8: '*她伸手牵住你。外面的乐声像是离你们越来越远了。' },
    22: { 5: '紫弦|今晚，愿意留下来陪我吗？' },
  }
  function lineList() {
    const page = r.page,
      d = SCRIPT[page],
      out = []
    const options = forkLabels[page],
      flags = Object.values(r.flags)
    const echo = r.echo && !st.quiet ? Wardrobe.catalog[r.id][r.echo.look].choices[r.echo.route][4] : ''
    const scene = globalThis.StarportRules?.('story.lines', {
      page, name: by(r.id).name, time: d.time, lines: d.lines, echo, flags, conditions: [...flagKeys],
      first: r.flags.first, options, picked: r.picked[page], pos: r.pos, quiet: st.quiet,
      masks: page === 38 ? masks : undefined, soft: softLines[page],
    })
    if (scene) {
      if (scene.picked != null) r.picked[page] = scene.picked
      return scene.lines
    }
    let time = d.time
    const push = (who, t) => {
      if (!t) return
      const u = { who, t, time }
      out.push(u)
    }
    if (echo) push(by(r.id).name, echo)
    for (let i = 0; i < d.lines.length; i++) {
      let l = d.lines[i]
      if (l.startsWith('!')) {
        if (l.includes('翌日') || l.includes('夜深')) {
          time = (l.includes('翌日') ? '翌日 ' : '') + l.split('/')[1].trim()
          continue
        }
        if (options) {
          const pair = d.lines.slice(i + 1, i + 3)
          i += 2
          const soften = st.quiet && [23, 34, 40].includes(page)
          // 已经作答时只切换显示。未作答时等读到选项才记下舒缓默认值。
          if (soften && r.pos >= out.length) r.picked[page] ??= 1
          const selected = soften ? 1 : r.picked[page]
          if (selected == null) {
            out.push({
              who: by(r.id).name,
              t: out.at(-1)?.t || '你想怎么回应？',
              time,
              prompt: true,
              choices: options,
            })
            continue
          }
          push('', pair[selected].split('|')[1])
        }
        continue
      }
      if (page === 38 && i === 0) push('', masks[r.flags.first === '右' ? 0 : 1])
      if (st.quiet) l = softLines[page]?.[i] ?? l
      if (!l) continue
      if (l.startsWith('*')) push('', l.slice(1))
      else {
        let [who, t] = l.split('|')
        if (flagKeys.has(who)) {
          if (flags.includes(who)) push('', t)
        } else push(who, t)
      }
    }
    return out
  }
  function sceneryFor(p) {
    if ([8, 9, 10, 11, 12].includes(p)) return 'collect2.jpg'
    if (p >= 13 && p <= 17) return 'ball'
    if (p >= 18 && p <= 25) return 'tower'
    if ([30, 32].includes(p)) return 'sea'
    if ([34, 40].includes(p)) return 'spa'
    if ([35, 33, 41].includes(p)) return 'collect1.jpg'
    if (p >= 36) return 'festival'
    return 'port0.jpg'
  }
  function landscape(key) {
    return key.includes('.') ? `<img src="${asset(key)}" alt="">` : window.scenery(key)
  }
  function showReader() {
    if (st.quiet && [23, 24].includes(r.page)) {
      r.page = 25
      r.pos = 0
      r.picked = {}
    }
    const p = r.page,
      d = SCRIPT[p],
      id = r.id
    screen(
      'read',
      r.viewOnly ? '结局回看' : by(id).chapter,
      r.viewOnly ? () => memories(id) : home,
      `<button class="toptext" aria-label="记录" onclick="G.log()">${icon('book', 18)}<span>记录</span></button><button class="toptext" id="auto" aria-pressed="false" onclick="G.auto()">${icon('play', 15)}自动</button><button class="toptext" onclick="G.skip()">${icon('more', 19)}快进</button>${ico('隐藏界面，欣赏场景', 'eye', 'G.hideUI()')}`,
    )
    app.style.setProperty('--tint', tones[id])
    const scene = sceneryFor(p),
      look = [3, 5, 6, 30, 35, 36, 41].includes(p) ? 'field' : attire(id)
    app.innerHTML = `<div class="panorama">${landscape(scene)}</div><div class="scene-skirt"></div><div class="partnerArt ${look === 'gala' ? 'formal' : ''}">${portrait(id, look)}</div>
 <div id="sceneHead"><small id="location"></small><h1>${d.title}</h1>${lineStar}</div><div class="replies" id="replies"></div>
 <button class="speech" onclick="G.next()"><span class="who"></span><span class="said" aria-live="polite"></span><span class="speechHint"></span></button>
 <button class="showUI" onclick="G.hideUI()">${icon('eye', 18)} 回到剧情</button>`
    storyRig = window.Companion?.mount(app, { asset, id, key: look, name: by(id).name, sfx, scope: 'read', onReact: halt })
    dispose = () => {
      storyRig?.dispose()
      storyRig = null
    }
    renderLine()
  }
  function narrating() {
    return mode === 'read' && r
  }
  function halt() {
    freeze()
    const b = $('#auto')
    if (b) {
      b.innerHTML = icon('play', 15) + '自动'
      b.setAttribute('aria-pressed', 'false')
    }
  }
  function renderLine() {
    clearTimeout(timer)
    const all = lineList(),
      p = r.page,
      d = SCRIPT[p]
    r.pos = Math.min(r.pos, all.length - 1)
    if (all[r.pos + 1]?.prompt) {
      note()
      r.pos++
    }
    const u = all[r.pos]
    const choice = u.prompt || r.pos === all.length - 1
    const card = u.prompt ? all[r.pos - 1] : u
    $('#location').innerHTML = icon('clock', 16) + card.time + '　　 ' + d.where
    $('.who').innerHTML = icon('star', 16) + (card.who || '旁白')
    $('.said').textContent = card.t
    storyRig?.say(card.who === by(r.id).name ? card.t : '')
    if (canMove())
      $('.said').animate(
        [
          { opacity: 0.18, transform: 'translateY(4px)' },
          { opacity: 1, transform: 'none' },
        ],
        { duration: 210 },
      )
    $('.speechHint').innerHTML = choice
      ? '请选择'
      : `<small>${r.pos + 1} / ${all.length}</small>　继续 ${icon('next', 16)}`
    app.classList.toggle('has-reply', !!choice)
    let list = []
    if (choice) {
      halt()
      const exit = !u.prompt && globalThis.StarportRules?.('story.exit', {page: p, links: d.links, quiet: st.quiet})
      if (u.prompt) list = u.choices.map((v, i) => [v, `G.smallChoice(${i})`, 'p' + p + '-' + i])
      else if (exit ? exit.action === 'prep' : [3, 30, 36].includes(p))
        list = [[st.pool.draws ? '编队出战' : '召唤支援伙伴', 'G.prep()']]
      else if (exit ? exit.action === 'assist' : [35, 41, 11, 12, 16, 17, 21, 24, 25].includes(p))
        list = [['解锁默契，体验次日战斗', 'G.assist()']]
      else if (exit ? exit.action === 'tomorrow' : [33, 34, 39, 40].includes(p))
        list = [['等到明早，听她的回应', `G.go(${exit?.page ?? (p < 36 ? 35 : 41)})`]]
      else
        list = (exit?.links ?? d.links.filter(([to]) => !(st.quiet && to === 23)))
          .map(([to, label]) => [label, `G.go(${to})`, p + '-' + to])
    }
    const seen = (x) => (x && st.branches[x] ? icon('check', 17) : '')
    $('#replies').innerHTML = list
      .map(
        ([l, a, k], i) =>
          `<button class="answer" onclick="${a}"><span>${String(i + 1).padStart(2, '0')}</span><b>${l.replace(/\s*·\s*(亲密(?:描写)?)$/, (_, tag) => (st.quiet ? '' : ' <em>' + tag + '</em>'))}</b>${seen(k)}${icon('next', 18)}</button>`,
      )
      .join('')
    if (!choice && auto) timer = setTimeout(next, Math.min(6500, 1470 + card.t.length * 83))
    persist()
  }
  function note() {
    const d = lineList()[r.pos]
    if (d && !d.prompt) r.history.push([d.who || '旁白', d.t])
    if (r.history.length > 125) r.history.shift()
  }
  function go(n) {
    if (!narrating()) return
    note()
    if (!r.viewOnly) st.branches[r.page + '-' + n] = true
    sfx('magic')
    visit(n)
  }
  function smallChoice(i) {
    if (!r.viewOnly) st.branches['p' + r.page + '-' + i] = true
    r.picked[r.page] = i
    renderLine()
  }
  function next() {
    if (!narrating() || panel.open) return
    if (app.classList.contains('has-reply')) {
      if (canMove()) $('#replies').animate([{ transform: 'translateY(-4px)' }, { transform: 'none' }], { duration: 230 })
      return
    }
    note()
    r.pos++
    renderLine()
  }
  function skip() {
    if (!narrating()) return
    halt()
    const all = lineList()
    while (r.pos < all.length - 1 && !all[r.pos].prompt) {
      note()
      r.pos++
    }
    renderLine()
  }
  function log() {
    halt()
    dialog(
      '剧情记录',
      `<div class="history">${r.history
        .concat([[lineList()[r.pos]?.who || '旁白', $('.said').textContent]])
        .map(([p, t]) => `<p><b>${p}</b>${t}</p>`)
        .join('')}</div>`,
    )
    $('.history').scrollTop = 999999
  }
  // First-morning tutorial. Each keepsake is a different action, not a stat-only bonus.
  function assist() {
    const id = r.id,
      v = r.venue,
      skill = cooperate[v]
    r.phase = 'assist'
    persist()
    screen('assist', '次日 · 并肩演练', r.viewOnly ? () => memories(id) : home)
    app.style.setProperty('--tint', tones[id])
    let lock = false,
      start = performance.now(),
      phase = 0,
      wait
    const clean = () => {
      clearTimeout(wait)
    }
    dispose = clean
    const label = {
      8: '先选中受击的紫弦，再点团长分担重击。',
      13: '在光点经过第三拍时，点击打断。',
      18: '点亮星，再点击旁边的暗星追射。',
      32: '治疗只缺 10 点生命的同伴，把溢出的治疗分给队友。',
      38: '找出铃铛最先闪光的真身。',
    }[v]
    function badge(i) {
      if (v === 8) return i === 0 ? pic(1, 70) : `<span class="fc-captain">${icon('shield',36)}</span>`
      if (v === 32) return pic(i === 0 ? 2 : 8, 70)
      if (v === 38) return `<img src="${asset('relic38.webp')}" alt="" class="fc-chime">`
      return icon('star', 42)
    }
    const seal = (i, title, t) =>
      `<button data-n="${i}" class="orb" aria-label="${title}" style="--delay:${[0.84, 0.19, 0.5][i]}s">${badge(i)}<b>${title}</b><small>${t}</small></button>`
    app.innerHTML = `<div class="mid"><div class="report tutorial" data-move="${v}"><div class="kicker">${by(id).name}　/　协作技</div><h1>${skill}</h1><p>${mechanics[v]}</p><div id="lesson">${v === 8 ? seal(0, '紫弦', '即将受击') + seal(1, '团长', '分担伤害') : v === 13 ? '<div class="beats"><i>一</i><i>二</i><i>三</i><span></span></div><div class="btns"><button class="ctl gold" data-n="0">打断</button><button class="ctl" data-n="1">辅助停拍</button></div>' : v === 18 ? seal(0, '亮星', '弱点') + seal(1, '暗星', '隐藏') : v === 32 ? seal(0, '璃歌', '90 / 100') + seal(1, '艾琳', '38 / 100') : [0, 1, 2].map((i) => seal(i, '狐影' + ['一', '二', '三'][i], '观察铃光')).join('')}</div><p id="cue">${label}</p></div></div>`
    let cue = $('#cue')
    if (v === 13) {
      let marker = $('.beats span')
      start = performance.now()
      marker.animate([{ left: '0%' }, { left: '100%' }], { duration: 2400, iterations: Infinity })
    }
    $('#lesson').onclick = (e) => {
      let b = e.target.closest('[data-n]')
      if (!b || lock) return
      let i = +b.dataset.n
      const bad = (t) => {
        cue.textContent = t
        sfx('hit')
        if (canMove())
          b.animate([{ transform: 'translateX(6px)' }, { transform: 'translateX(-6px)' }, { transform: 'none' }], {
            duration: 200,
          })
      }
      if ([8, 18].includes(v)) {
        if (i !== phase) return bad(phase ? '点亮第二个目标。' : label)
        if (!phase++) {
          b.classList.add('glowing')
          if (v === 18) {
            weaponFx(1, ...coords(b))
            $('[data-n="1"] small').textContent = '追击'
          }
          cue.textContent = v === 8 ? '再点团长，接下这一击！' : '看见了，追射第二颗星！'
          return
        }
      }
      if (v === 13 && !i && (performance.now() - start) % 2400 < 1560)
        return bad('提前出手，格挡减伤。等到第三拍再试，或用辅助停拍。')
      if (v === 32 && i === 1) return bad('艾琳的缺口太大，治疗不会溢出。试试另一位。')
      if (v === 38 && i !== 1) return bad('这只是残影。再看下一轮铃光。')
      lock = true
      weaponFx(id, ...coords(b))
      sfx('magic')
      cue.textContent = {
        8: '伤害 100 → 每人承受 35 点',
        13: '第三拍命中，蓄力已打断！',
        18: '双星贯穿！追加一次免费射击',
        32: '璃歌 +10 生命，艾琳 +25 护盾',
        38: '真身现形，成功打断！',
      }[v]
      wait = setTimeout(complete, 1120)
    }
  }
  function coords(b) {
    const o = b.getBoundingClientRect()
    return [o.x + o.width / 2, o.y + o.height / 2]
  }
  function complete() {
    if (r.phase !== 'assist') return
    const id = r.id,
      k = r.last
    r.phase = 'end'
    if (r.viewOnly) return summary()
    const award = globalThis.StarportRules?.('story.dawn', {
      known: !!st.endings[k], dawn: !!st.dawns[id], equipped: !!st.moves[id], replay: !!r.replay,
    })
    r.newEnd = award ? !!award.bond : !st.endings[k]
    r.firstMorning = award ? !!award.tickets : !st.dawns[id]
    if (r.firstMorning) {
      st.dawns[id] = true
      st.pool.tickets += award?.tickets ?? 5
    }
    if (r.newEnd) {
      inc(st.bonds, id, award?.bond ?? 15)
      inc(st.xp, id, award?.xp ?? 50)
    }
    const snapshot = {
      id,
      flags: clone(r.flags),
      venue: r.venue,
      support: r.support,
      last: k,
      page: r.page,
      picked: clone(r.lastActions || r.picked),
    }
    st.endings[k] = snapshot
    if (award ? award.equip : !st.moves[id] || !r.replay) st.moves[id] = k
    persist()
    sfx('win')
    summary(true)
  }
  function tokenCard(venue) {
    const crew = st.campaign || Campaign.initial()
    const set = Campaign.relics(st, crew.deck)
    const token = set.options.find(o => o.id === venue && o.unlocked)
    if (!token?.hero) return
    const selected = venue === set.selected
    const before = selected ? set.base : Campaign.deckCards(crew.deck, crew)[set.slot]
    dialog('远征信物 · ' + token.name, StarRuntime.folio.keepsake({
      token, slot: set.slot, selected, before, busy: !!crew.battle, owner: by(token.hero).name,
      image: asset('relic' + venue + '.webp'), deck: Campaign.decks.find(d => d.id === crew.deck).name,
    }, icon), 'fc-token-panel')
  }
  function useToken(venue, revert) {
    st.campaign ??= Campaign.initial()
    if (revert && st.campaign.relic !== venue) return
    if (!Campaign.equipRelic(st, revert ? 0 : venue)) return
    save()
    sfx('magic')
    tokenCard(venue)
    toast(revert ? '已恢复牌组原牌' : '已装备，下一场远征生效')
  }
  const morningNotes = [
    '',
    '早班我替你们签过了。别急着回来，港口的雾还没散。',
    '面包店开门了。给你们留了靠窗的两把椅子，慢慢来。',
    '今早抽到一支大吉签。你们俩昨晚是不是许了同一个愿？',
    '我把哨兵调去了西堤。东门到日上三竿才会有人过。',
    '炉火还温着。门口的食盒有两层，底下那层别忘了拿。',
    '听说有人一夜没睡。放心，观星台的值班簿上没有你们的名字。',
    '钥匙收到了。后门的锁我上过油了，随时回来都不会惊动人。',
    '巡夜一切平安。我烤了些柠檬小饼，分了两份，没放太多糖。',
  ]
  function summary(earned = false) {
    const p = by(r.id),
      k = r.last
    screen('end', r.viewOnly ? '回看完成' : '邀约完成', r.viewOnly ? () => memories(p.id) : home)
    const name = k === 22 && r.page === 25 ? '发带' : trophies[k]
    const reward = window.Campaign?.relics(st).options.find(o => o.id === r.venue && o.unlocked)
    const emblem = reward ? `<button class="fc-claim" onclick="G.tokenCard(${r.venue})">
      <img alt="" src="${asset('relic' + r.venue + '.webp')}">
      <span><b>远征信物 · ${reward.name}</b><small>${[reward.card.element, '攻 ' + reward.card.attack, reward.card.shield && '盾 ' + reward.card.shield, reward.card.heal && '疗 ' + reward.card.heal].filter(Boolean).join('　')}　${reward.card.desc}</small></span>
      ${icon('next',18)}</button>` : ''
    app.innerHTML = `<div class="panorama">${landscape(sceneryFor(k))}</div><div class="mid"><section class="report">
 <div class="kicker">${icon('heart', 19)} ${p.name}　结局 ${shown(p.id)} / ${endings[p.id].length}</div>
 <h1>${SCRIPT[k].title}</h1>
 <p>纪念品「${name}」　·　默契「${cooperate[r.venue]}」</p>
 <div class="success">${earned && r.firstMorning ? '契约信 +5　' : ''}${earned && r.newEnd ? '经验 +50　好感 +15' : '已收录至回忆长廊'}</div>
 ${r.support ? `<p><b>${by(r.support).name}来信</b><br>「${morningNotes[r.support]}」</p>` : ''}
 ${emblem}
 <div class="btns">${st.moves[r.id] !== k ? bt('以此夜继续', 'G.keep()', 'gold') : bt('契约召唤 · ' + st.pool.tickets, 'G.summon()', 'gold')}${bt('回看分支', `G.memories(${p.id})`)}${bt('再赴新约', 'G.home()')}</div>
 <div class="btns">
   <button class="linkBtn" onclick="G.restart(${p.id})">从头再约${p.name}</button>
 </div></section></div>`
  }
  function keep() {
    st.moves[r.id] = r.last
    save()
    summary()
    toast('已选为两人共同的记忆')
  }
  function memories(id) {
    if (id < 1 || id > 3) id = st.featured || 1
    const nightCount = mains.reduce((n, u) => n + (window.Afterhours?.progress(st, u.id).seen || 0), 0)
    const keepsakes = window.Afterhours?.keepsakes(st,id) || []
    screen('mem', '回忆长廊', home, `<span class="counter">结局　${Object.keys(st.endings).length + nightCount} / 19</span>`)
    const list = id === 1 ? [7, 8, 13, 18] : id === 2 ? [32] : [38],
      p = by(id)
    const route = (k) =>
      k === 7 ? [] : id === 1 ? (k === 8 ? [11, 12] : k === 13 ? [16, 17] : [21, 22]) : endings[id]
    const memento = (k) => route(k).some(e => st.endings[e]) ?
      `<button class="fc-memento" onclick="G.tokenCard(${k})"><img alt="" src="${asset('relic' + k + '.webp')}">查看信物牌 ${icon('next',14)}</button>` : ''
    app.innerHTML = `<div class="scroll"><div class="memwrap">
 <div class="tabs">${mains.map((u) => `<button class="${u.id === id ? 'sel' : ''}" onclick="G.memories(${u.id})">${pic(u.id, 42)}${u.name} <small>${shown(u.id)}/${endings[u.id].length}</small></button>`).join('')}</div>
 <section class="timeline"><div class="timeline-head"><h1>${p.chapter}</h1><div class="btns">${st.battles[id] ? bt(icon('play', 13) + '战后短片', `G.memFilm(${id})`) : ''}${keepsakes.length ? bt(icon('play', 13) + '夜游尾声', `G.memCoda(${id})`) : ''}${bt(st.runs[id]?.phase === 'end' ? '重新赴约' : st.runs[id] ? '继续邀约' : '开启邀约', st.runs[id]?.phase === 'end' ? `G.restart(${id})` : `G.start(${id})`, 'gold')}</div></div>
 ${StarRuntime.chorus.invite(st,Campaign,id,asset,icon)}
 ${StarRuntime.returning.invite(Campaign.homeward.list(st),id,icon)}
 ${StarRuntime.travel.invite(st.campaign,id,icon)}
 ${letterBook(id)}
 ${Lobby.nightLink?.(st, id, true) || ''}
 ${keepsakes.length ? '<div class="keepsakes">' + keepsakes.map(({idx, name, title, line}) =>
   `<button onclick="G.afterhours(${id},${idx})" title="重温《${title}》"><b>${icon('rewind', 15)} ${title}</b><span>${name}</span><small>「${line}」</small></button>`
 ).join('') + '</div>' : ''}
 ${list
   .map(
     (
       k,
     ) => `<article class="route"><h3>${icon('pin', 20)}${venues[k] || '三岔路口'}<small>${st.visits[k] && k !== 7 ? cooperate[k] : ''}</small>${memento(k)}</h3>
 <div class="forkList">${[k, ...(id === 1 && k !== 7 ? [k + 1, k + 2, ...(k === 18 ? [22] : [])] : [])].map((n) => `<button class="fork" ${st.visits[n] ? `onclick="G.revisit(${n})"` : 'disabled'}>${icon(st.visits[n] ? 'rewind' : 'lock', 16)}${st.visits[n] ? SCRIPT[n].title : '未到达'}</button>`).join('')}</div>
 <div class="endList">${route(k)
   .map(
     (e) =>
       `<button ${st.endings[e] ? `onclick="G.watch(${e})"` : 'disabled'}>${icon(st.endings[e] ? 'book' : 'lock', 18)} ${st.endings[e] ? SCRIPT[e].title : '未收录的结局'}${st.moves[id] === e ? ' · 当前' : ''}</button>`,
   )
   .join('')}</div></article>`,
   )
   .join('')}
 <p class="muted">回看结局、夜游和私笺会保留阅读进度。选择回溯节点将从该处接着读，已收录的结局会保留。</p>
 </section></div></div>`
  }
  function watch(k) {
    if (!st.endings[k]) return
    const last = clone(st.endings[k])
    r = {
      ...last,
      page: k === 22 ? (st.quiet ? 25 : last.page) : k,
      pos: 0,
      phase: 'read',
      history: [],
      // 结局回看用临时副本。只有主动回溯节点和重新赴约才替换邀约进度。
      viewOnly: true,
    }
    showReader()
  }
  window.G = {
    close,
    showcase,
    reviewConsole,
    logbook,
    back: () => back?.(),
    home,
    dressing,
    afterhours,
    crusade,
    frontier,
    options,
    audioState: () => st,
    audio: audioToggle,
    quiet() {
      st.quiet = !st.quiet
      if (st.quiet)
        Object.values(st.runs).forEach((u) => {
          u.history = []
          if (u.echo) {
            u.pos = Math.max(0, u.pos - 1)
            u.echo = null
          }
        })
      save()
      options()
    },
    full: async () => {
      close()
      try {
        if (document.fullscreenElement) await document.exitFullscreen()
        else await document.documentElement.requestFullscreen()
      } catch {
        toast('当前浏览器不支持全屏')
      }
    },
    askReset,
    reset() {
      try {
        replaceProgress(fresh())
        if (window.StarCrusade?.shouldBootOnboarding?.(st)) crusade('onboarding')
      } catch (error) {
        options(2)
        toast(error.message)
      }
    },
    start,
    restart,
    summon,
    gallery,
    info,
    equipTech,
    tokenCard,
    useToken,
    weapon3d,
    card,
    art,
    ensembleArt,
    wear,
    closet,
    cardDate,
    date,
    queenDate,
    queenPrep,
    queenFight,
    queenFilm,
    queenRewards,
    heroVideo,
    practice,
    memories,
    concert,
    postcards,
    homeward,
    revisit(n) {
      rewind(n, true)
    },
    watch,
    next,
    skip,
    go,
    log,
    smallChoice,
    hideUI() {
      halt()
      document.body.classList.toggle('hiddenui')
    },
    auto() {
      if (auto) halt()
      else if (!app.classList.contains('has-reply')) {
        auto = true
        const b = $('#auto')
        if (b) {
          b.innerHTML = icon('pause', 14) + '暂停'
          b.setAttribute('aria-pressed', 'true')
        }
        renderLine()
      } else toast('请先选择你想做的事')
    },
    partner(id) {
      r.support = id
      prep()
    },
    preview() {
      weaponFx(r.id, innerWidth * 0.32, innerHeight * 0.43)
    },
    prep,
    fight,
    afterWin,
    film: (id) => film(id, rewards),
    memFilm: (id) => film(id, () => memories(id)),
    memCoda: (id) => {
      if (Afterhours.keepsakes(st, id).length) film(id, () => memories(id), true)
    },
    assist,
    keep,
  }
  document.addEventListener('keydown', (e) => {
    if (panel.open || e.altKey || e.ctrlKey || e.metaKey || e.isComposing || e.target?.matches?.('input,textarea,select')) return
    if (document.body.classList.contains('hiddenui')) {
      if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter' || e.key === 'h' || e.key === 'H') {
        e.preventDefault()
        G.hideUI()
      }
      return
    }
    if (e.key === 'Escape' && ['read', 'mem', 'prep', 'gallery', 'end', 'tryst', 'studio', 'journal','concert','homeward','travel','crusade'].includes(mode)) {
      back?.()
      return
    }
    if (mode === 'tryst') {
      if (/^[12]$/.test(e.key)) {
        const pick = document.querySelectorAll('.tryst-answer')[+e.key - 1]
        if (pick) { e.preventDefault(); pick.click() }
      } else if ((e.key === 'Enter' || e.key === ' ') && !e.target?.matches?.('button:focus-visible')) {
        const cta = document.querySelector('.tryst-buttons .ctl.gold')
        if (cta) { e.preventDefault(); cta.click() }
      }
      return
    }
    if (mode === 'assist') {
      if (/^[1-3]$/.test(e.key)) {
        const orb = document.querySelector('#lesson [data-n="' + (+e.key - 1) + '"]')
        if (orb) { e.preventDefault(); orb.click() }
      } else if (e.key === ' ' && !e.target?.matches?.('button:focus-visible')) {
        const beat = document.querySelector('#lesson .ctl.gold[data-n="0"]')
        if (beat) { e.preventDefault(); beat.click() }
      }
      return
    }
    if (mode === 'prep') {
      if (/^[1-7]$/.test(e.key)) {
        const ally = document.querySelectorAll('.friends button')[+e.key - 1]
        if (ally) { e.preventDefault(); ally.click() }
      } else if (e.key === 'Enter' && !e.target?.matches?.('button:focus-visible')) {
        document.querySelector('.brief .ctl.gold')?.click()
      }
      return
    }
    if (mode === 'reward' && e.key === 'Enter' && !e.target?.matches?.('button:focus-visible')) {
      document.querySelector('.report .ctl.gold')?.click()
      return
    }
    if (!narrating()) return
    if (e.key === 'l' || e.key === 'L') { e.preventDefault(); log(); return }
    if (e.key === 'a' || e.key === 'A') { e.preventDefault(); G.auto(); return }
    if (e.key === 'h' || e.key === 'H') { e.preventDefault(); G.hideUI(); return }
    if (
      (e.key === ' ' || e.key === 'ArrowRight' || e.key === 'Enter') &&
      !e.target?.matches?.('button:focus-visible')
    ) {
      e.preventDefault()
      next()
    }
    if (/^[1-3]$/.test(e.key)) document.querySelectorAll('.answer')[+e.key - 1]?.click()
  })
  $('#sky').style.backgroundImage = `url("${asset('port0.jpg')}")`
  $('#dust').innerHTML = Array.from(
    { length: 68 },
    (_, i) =>
      `<i style="top:${(i * 109.6) % 100}%;left:${(i * 67.1) % 100}%;animation-delay:-${(i % 7) + 0.04 * i}s;--s:${i % 7 === 0 ? 4 : 2}px"></i>`,
  ).join('')
  home()
  if (unreadable !== null) options(2)
  else if (/(?:^|[?&])review=1(?:&|$)/.test(window.location?.search||'')) raid ? reviewConsole() : showcase()
  else if (window.StarCrusade?.shouldBootOnboarding?.(st)) crusade('onboarding')
  if (saveWarning) toast(saveWarning)
  else if (migrated && save()) toast('已复制旧版进度，原档保留')
})()
