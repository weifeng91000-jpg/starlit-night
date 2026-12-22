// Everything on this screen is local. The imported object stays separate until confirmation.
;(() => {
  'use strict'
  const tabs = ['体验', '玩法指南', '本地存档']
  const guides = [
    ['blade','战术讨伐与二十群芳','从大厅下方「战术讨伐」（快捷键 K）进入三人小队回合制打怪升级主线：从 20 位五属性（月/水/风/火/光）、四大职能（强袭/破盾/守护/治愈）成年伙伴中编组 3 人同屏出战。普攻恢复战技点，战技与对应弱点属性可击碎首领护盾触发 Break 眩晕与 1.5 倍增伤；满 100% 绯欲值可释放全屏羞耻爆衣奥义，随关卡进度自动升级并解锁私密装扮 CG 与实机剧情视频节点（支持自动战斗与 2 倍速）。'],
    ['map','星夜远征','从大厅下方的罗盘出发。任选两位已结契伙伴，搭配一组战术牌。对手每拍会亮出意图，选中手牌先看生命和增益变化，再点「出牌」或向上拖动。点「提示」可以看推荐理由。'],
    ['blade','四拍决胜','两张不同元素的牌先后打出可触发连携。护盾能保留到局末，蓄势只加强下一拍。每局最多四拍，先赢两局就胜出。手牌会留到下一局，必要时可以让局。'],
    ['star','什么时候强化','从 1-4 开始，出牌获得 1 格星能，连携再加 1 格。攒满 3 格可强化，也可以带到下一局。对手满能时一定会强化。用克制牌迎击，可削弱对手的强化。'],
    ['rewind','输了怎么复盘','在普通远征或传奇结算中点「同局再试」，从本次进入战斗后做过的选择重新打。起手与抽牌顺序保留，对手会应变，练习可以撤回。返回后保留正式战绩，不会重复发奖。'],
    ['map','战前怎么选牌','点关卡的「两拍拆招」，试试交换出牌顺序。首领的练习藏在「配队提示」中。星印是额外挑战，遇到「需调牌」可查看缺口，也能照常开战。阵容册可保存四套搭配。'],
    ['cards','解锁更多牌局','通关 1-5 开放星港牌会。先赢一场切磋，再与同一位伙伴争牌。通关 2-5 可自组战术或到牌会挑战双灯守港。通关 3-5 后，试试带着灯火连战三更。'],
    ['ticket','怎样获得契约信','普通关首胜 1 封，首领首胜 3 封，击败已通关的首领再得 1 封。武器试炼每位伙伴首次取胜也会给 1 封。1-3 首胜结契绯雪，已拥有时另得 1 封。'],
    ['cards','契约召唤','在「爆率设置」查看每位伙伴的实际概率。连续 9 抽都是 SR，第 10 抽必得 SSR 或 UR。连续 19 抽没抽到 UR，第 20 抽必得 UR。重复契约转成 30 点经验。「无限试抽」独立计数，退出清空。'],
    ['heart','她会记得','在大厅切换装扮再进入「私密邀约」，每套都有两封私笺。主线邀约包含分支与战斗。夜游有独立故事和小游戏，通关两场远征或好感达到 12 可解开第三条路线。已收录的私笺和纪念品可以从回忆长廊重温。'],
    ['book','专属战术与归航','远征地图点「专属战术」。紫弦、璃歌、绯雪各有四种替换选择。收录她的私笺、主线或夜游结局，或通关 1-5 解锁回忆牌。好感 12 或通关 3-5 解锁誓约牌。从 1-3 起，在胜场里完成她的招式目标，再回应归航邀约，还能解锁追潮和归灯。'],
    ['eye','互动与试穿','大厅默认展示 UR 焰姬与三位 SSR 的「星夜合照」，可直接轻触画中任一女主切换与对话，或点「单人立绘」查看换装与六处触点互动。3D 试衣间支持拖动或方向键旋转升降、滚轮或加减号缩放，点「应用至主页」保存装扮；星港留影可选原景、柔光、清辉、暖宵四档打光，并用 [ ] 逐帧定格。'],
    ['next','键盘与续玩','大厅按 1–4 或方向键切换角色（4 为 UR 焰姬），G 切换星夜合照与单人立绘，空格交谈，C 换装或看珍藏卡，J 打开手账。邀约按空格或回车继续，1–3 选择回答，A 自动、L 记录、H 隐藏界面。远征按 1–6 选牌、B 强化、H 提示、C 对照、Q 耳语、S 换牌、P 让局、X 倍速；残局、同局再试与武器试炼均支持 Z 撤回；争牌与巡夜支持数字键选牌选路。'],
  ]
  const button = (action,text,cls='') => `<button type="button" class="ctl ${cls}" data-pref="${action}">${text}</button>`
  function summary(s) {
    const fields = [['远征', s.cleared+' / 30'], ['图鉴', s.owned+' / 8'], ['契约信', s.tickets+' 封'],
      ['主线结局', s.endings+' / 10'], ['夜游结局', s.night+' / 9'], ['私笺', s.letters+' / 14']]
    if (s.raid) fields.unshift(['讨伐',s.raid.cleared+' / 12'],['群星',s.raid.owned+' / 20'],['祈愿',s.raid.draws+' 次'],['装扮',s.raid.art+' / 12'],['影片',s.raid.videos+' / 6'])
    return `<div class="pf-state"><strong>${s.name} <small>${s.battle ? '第 '+s.battle+' 关战斗中' : '已召唤 '+s.draws+' 次'}</small></strong>
      <div class="pf-stats">${fields.map(([label, value])=>`<span>${label}<b>${value}</b></span>`).join('')}</div></div>`
  }
  function download(text) {
    const url = URL.createObjectURL(new Blob([text],{type:'application/json;charset=utf-8'}))
    const a = document.createElement('a')
    const date = new Date()
    const name = [date.getFullYear(),date.getMonth()+1,date.getDate(),date.getHours(),date.getMinutes(),date.getSeconds()].map(n=>String(n).padStart(2,'0')).join('')
    a.download = '星夜契约-' + name + '.json'
    a.href = url
    document.body.append(a)
    a.click()
    a.remove()
    setTimeout(()=>URL.revokeObjectURL(url),60000)
  }
  function mount({st,panel,dialog,notice,unreadable,rescue,sfx,toggleSound,volume,save,backup,replace,preview:openScenes,rehearsal,compass}, tab = 0) {
    dialog('游戏设置',`<div class="pref-root"></div>`,'pref-panel')
    const root = panel.querySelector('.pref-root')
    const q = s => root.querySelector(s)
    const a = window.Archive
    let pending, selection = 0, currentTab = tab
    const status = () => rehearsal?'试演中 · 退出后清空':(notice() || unreadable != null) ? '当前仅保留本页进度' : '当前浏览器自动存档'
    function message(text) {
      const area = q('.pf-message')
      if(!area) return
      area.textContent = text
      area.scrollIntoView?.({block:'nearest'})
    }
    function sound() {
      const range = (key,title) => {
        const n = Math.round(100*st.sound[key])
        return `<label class="pf-range"><span>${title}</span><input type="range" data-mix="${key}" aria-label="${title}" value="${n}" min="0" max="100" step="1"><output>${n}%</output></label>`
      }
      const toggle = (key, title, on) => `<button type="button" data-pref="${key}" class="pf-toggle" aria-label="${title}" aria-pressed="${on}"><i></i>${on?'已开':'已关'}</button>`
      return `${openScenes?'<button type="button" data-pref="preview" class="rv-open"><img width="44" height="44" src="'+compass+'" alt=""><span><b>'+(rehearsal?'返回星港试演':'星港试演')+'</b><small>'+(rehearsal?'切换临时场景或恢复原有存档':'抢先体验进阶战斗与三人邀约')+'</small></span>'+icon('next',18)+'</button>':''}
        <div class="pf-row"><b>${icon('music',22)} 游戏声音</b>${toggle('sound','游戏声音',st.music)}</div>
        ${range('music','背景音乐')}${range('effects','音效')}
        <div class="pf-row"><b>${icon('moon',22)} 舒缓模式</b>${toggle('quiet','舒缓模式',st.quiet)}</div>
        <p>开启后略过主线中的私密文字，不影响战斗、奖励和主要结局。</p>
        <div class="pf-row"><b>${icon('cards',22)} 快速揭晓</b>${toggle('speed','快速揭晓',!!st.pool.quick)}</div>
        <p>召唤后直接查看结果，保底次数和概率保持不变。</p>
        <div class="pf-bottom">${button('full',icon('full',16)+' 切换全屏','thin')}<small><span class="pf-status">${status()}</span><br>星蚀版 3.0 · ${window.StarBattle?.version || '轻量模式'}</small></div>`
    }
    function storage() {
      if(rehearsal)return '<h3>试演进行中</h3><p>临时进度只在本页生效。退出试演后可继续原来的游戏。</p>'+button('preview','切换场景或退出试演','gold')
      if (!a) return '<p>存档组件尚未就绪。</p>'
      let data
      try { data = a.read(a.pack(st)) } catch (error) {
        return `<p>当前进度无法通过格式检查，已保留原数据。</p><div class="btns">${button('raw','保留原始副本')+button('import','选择存档')}</div>`
      }
      return `${unreadable != null ? '<p role="alert">原有存档无法读取，已保留原数据并暂停自动保存。请导入一份有效进度、还原备份，或选择重新开始。' + button('raw','导出原始副本','thin') + '</p>' : ''}${summary(data.summary)}
        <p>${notice() || '移动文件、切换版本或浏览器前，请先导出 JSON，再在新环境中导入。'}</p>
        <div class="btns">${button('export','导出存档','gold')+button('import','导入存档')}${backup()?button('undo','还原上次备份'):''}</div>
        <div class="pf-bottom">${button('paste','用存档文本','thin')}${button('reset','重新开始本版','thin')}</div>
        ${unreadable == null && rescue != null ? button('rescue','导出上次无法读取的原始副本','thin') : ''}`
    }
    function render(index) {
      currentTab = index
      pending = null
      const html = index===0 ? sound() : index===1 ?
        guides.map(([kind,title,text])=>`<details><summary>${icon(kind,18)}${title}</summary><p>${text}</p></details>`).join('') : storage()
      root.innerHTML = `<div class="pf-tabs" role="group" aria-label="设置分类">${tabs.map((name,i)=>`<button type="button" data-tab="${i}" aria-pressed="${i===index}">${name}</button>`).join('')}</div>
        <div class="pf-view">${html}</div>
        <input type="file" accept=".json,application/json" class="pf-file" aria-label="读取本地存档" hidden>
        <div role="status" class="pf-message"></div>`
      panel.scrollTop=0
    }
    function preview(text, restoring=false) {
      const data = a.read(text)
      const saved = data.state.campaign
      if (saved?.battle && !Campaign.normalize(saved,data.state.pool.owned,data.state).battle) {
        throw Error('无法恢复这份存档里的战斗。为保留战斗进度，已取消导入。')
      }
      if(st.crusade && !data.state.crusade) data.warnings.push('该文件没有讨伐记录。确认后将从初始讨伐进度开始。')
      pending = data
      q('.pf-view').innerHTML = `<h3>${restoring?'还原这份备份？':'要导入这份进度吗？'}</h3>${summary(data.summary)}
        <p>确认后会用上方进度替换当前进度。${notice()?'仅替换本页，无法自动备份，关闭前请导出。':unreadable!=null?'建议先导出无法读取的原始副本。':'替换前会自动保留一份备份，可在这里还原。'}</p>
        <div class="btns">${button('cancel','保留当前进度')+button('apply',restoring?'确认还原':'确认导入','gold')}</div>`
      message(data.warnings.join(' '))
    }
    root.onclick = e => {
      const b = e.target.closest('button')
      if (!b) return
      selection++
      if (b.dataset.tab !== undefined) return render(+b.dataset.tab)
      try {
        switch(b.dataset.pref) {
          case 'preview':return openScenes?.()
          case 'full': return G.full()
          case 'sound': toggleSound(); return render(0)
          case 'quiet': return G.quiet()
          case 'speed': st.pool.quick=!st.pool.quick;save();return render(0)
          case 'export': download(a.pack(st));return
          case 'raw': download(unreadable ?? JSON.stringify(st));return
          case 'rescue': download(rescue);return
          case 'import': q('.pf-file').click();return
          case 'paste': {
            q('.pf-view').innerHTML=`<p>可直接复制文本保存，或用已有的存档文本替换后点「预览进度」。</p>
              <textarea class="pf-raw" aria-label="存档文本" spellcheck="false"></textarea>
              <div class="btns">${button('cancel','返回')+button('select','全选文本')+button('read','预览进度','gold')}</div>`
            q('.pf-raw').value=a.pack(st)
            message('')
            return
          }
          case 'read':return preview(q('.pf-raw').value)
          case 'select':q('.pf-raw').focus();q('.pf-raw').select();return
          case 'undo':return preview(backup(),true)
          case 'cancel':return render(2)
          case 'apply':
            if (!pending) return
            try { replace(pending.state) }
            catch (error) { render(2); return message(error.message) }
            pending=null
            return
          case 'reset':return G.askReset()
        }
      } catch(error) {message(error.message)}
    }
    root.oninput = e => {
      const input=e.target, channel=input.dataset.mix
      if (!channel) return
      input.nextElementSibling.textContent=input.value+'%'
      volume(channel,input.valueAsNumber/100)
    }
    root.onchange = async e => {
      const input=e.target
      if (input.dataset.mix) {
        save()
        q('.pf-status').textContent=status()
        sfx(input.dataset.mix==='effects'?'magic':'unlock')
        return
      }
      const file = input.files?.[0]
      if (!file) return
      const id = ++selection
      const current = () => id === selection && root.isConnected && input.isConnected
      input.value=''
      try {
        if (file.size > a.maxBytes) throw Error('文件超过 1 MB，请选取本游戏导出的 JSON 存档。')
        const data = await file.text()
        if(current()) preview(data)
      } catch(error) {if(current()) message(error.message)}
    }
    root.onkeydown = e => {
      if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && e.target?.closest?.('.pf-tabs')) {
        e.preventDefault()
        const next = (currentTab + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length
        render(next)
        q('[data-tab="' + next + '"]')?.focus?.({ preventScroll: true })
      }
    }
    render(tab)
  }
  window.Preferences={mount}
})()

