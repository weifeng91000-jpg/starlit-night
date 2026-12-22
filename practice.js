// Each trial is short and standalone. Only the first win per character is persisted.
;(() => {
  'use strict'
  const trials = {
    1: { hp: [1, 1, 1], turns: 4, name: '逐月射靶', tint: '#dec5ff', tip: '点选有金色准星的星雀，逐一射穿弱点。' },
    2: {
      hp: [2, 3, 2],
      turns: 3,
      name: '回潮之阵',
      tint: '#96eff4',
      tip: '目标受 2 点伤害，相邻各受 1 点。每击中一只，治疗同伴 1 点。',
    },
    3: {
      hp: [1, 1, 1, 1, 1, 1],
      turns: 3,
      name: '穿云一线',
      tint: '#ffcfdd',
      tip: '点选一只星雀，从它开始向右穿透同排所有目标。',
    },
    4: {
      hp: [3, 2, 3],
      turns: 3,
      name: '陨火余烬',
      tint: '#ffba90',
      tip: '陨火对目标造成 3 点伤害，余烬在下一击前灼烧其邻居 2 点。',
    },
    5: {
      hp: [2, 2, 2],
      turns: 1,
      name: '红莲双印',
      tint: '#ffaea9',
      tip: '选择两只星雀标记。引爆时标记者受 2 点伤害，相邻各受 1 点。',
    },
    6: {
      hp: [1, 2, 1],
      turns: 4,
      name: '镜中月影',
      tint: '#dbbdff',
      tip: '先点蓄势的星雀架起月镜，再选另一只反射。两只各受 1 点伤害。',
    },
    7: {
      hp: [3, 1, 2],
      turns: 4,
      name: '疾风追猎',
      tint: '#9dffe0',
      tip: '从最虚弱的星雀开始。每次击破目标，下一刀伤害再加 1。',
    },
    8: {
      hp: [3, 3, 3],
      turns: 4,
      name: '圣剑裁决',
      tint: '#ffe499',
      tip: '点星雀或「开始蓄力」（可按空格），金条过半再按一次即可横扫全场。',
    },
  }
  const palettes = [
    ['#f6f0ff', '#a58cf6', '#563787', '#2f2757'],
    ['#f1ffff', '#66e3ea', '#3372ad', '#1c4365'],
    ['#fffad5', '#ffbe7d', '#d05c7a', '#7b304f'],
  ]
  // Small flying targets with independent wings, eye blinks and a glowing crest.
  function sprite(i) {
    const [face, v1, v2, v3] = palettes[i % 3],
      g = 'hp-star' + i
    const wing = (d) =>
      '<g transform="translate(90 85) scale(' +
      d +
      ' 1)"><g class="hp-wing">' +
      '<path d="M33-5Q65-51 86-51Q89-23 68-12Q78-14 81-10Q72 9 51 13Q65 12 65 17Q57 27 28 24Z" fill="url(#' +
      g +
      'w)" stroke="' +
      face +
      '" stroke-width="2"/>' +
      '<path d="M40 0Q72-21 81-44M39 8Q64-1 72-8" fill="none" stroke="' +
      v1 +
      '" stroke-width="2"/></g></g>'
    return (
      '<svg class="hp-wisp" viewBox="0 0 180 156" aria-hidden="true"><defs>' +
      '<linearGradient id="' +
      g +
      'w" x1="0" y1="0" x2=".2" y2="1"><stop stop-color="' +
      face +
      '"/><stop offset="1" stop-color="' +
      v1 +
      '"/></linearGradient>' +
      '<radialGradient id="' +
      g +
      '" cx=".37" cy=".16" r=".95"><stop stop-color="' +
      face +
      '"/><stop offset=".56" stop-color="' +
      v1 +
      '"/><stop offset="1" stop-color="' +
      v2 +
      '"/></radialGradient></defs>' +
      wing(1) +
      wing(-1) +
      '<g stroke="' +
      face +
      '" stroke-width="2"><path d="M62 117Q48 136 74 132L81 118 M118 117Q132 136 106 132L99 118" fill="#ffbc71"/>' +
      '<path d="M43 64Q30 29 44 20L70 38Q90 30 110 38L136 20Q150 29 137 64C162 106 132 129 90 129S18 106 43 64Z" fill="url(#' +
      g +
      ')"/></g>' +
      '<path d="M46 31L64 43L47 55ZM134 31L116 43L133 55Z" fill="' +
      v2 +
      '" opacity=".65"/>' +
      '<path d="M90 70C48 42 32 84 55 105C76 125 110 122 127 103C148 79 123 44 90 70Z" fill="' +
      face +
      '"/>' +
      '<g fill="' +
      v3 +
      '" class="hp-eyes"><ellipse cx="69" cy="83" rx="7" ry="11"/><ellipse cx="111" cy="83" rx="7" ry="11"/>' +
      '<circle cx="71" cy="79" r="3" fill="#fff"/><circle cx="113" cy="79" r="3" fill="#fff"/></g>' +
      '<path d="M81 91Q90 86 99 91L90 100Z" fill="#ffa853" stroke="#d97542" stroke-width="1"/>' +
      '<ellipse cx="57" cy="96" rx="7" ry="3" fill="#ff95ab"/><ellipse cx="123" cy="96" rx="7" ry="3" fill="#ff95ab"/>' +
      '<path d="M90 20Q93 44 111 48Q93 51 90 67Q87 51 69 48Q87 44 90 20" fill="#f9c35b" stroke="#fffada" stroke-width="2"/>' +
      '<path d="M90 33L96 48L90 54L84 48Z" fill="#fffbe1"/></svg>'
    )
  }
  function mountPractice(el, ctx) {
    const live = document.createElement('div')
    live.className = 'hp-root'
    el.replaceChildren(live)
    const heroes = Object.values(ctx.people).filter(Boolean)
    const find = (id) => heroes.find((p) => p.id === id)
    const art = (id) => ctx.asset('asset' + id + '.webp')
    const q = (s) => live.querySelector(s)
    let id, trial, hp, moves, healing, marked, burn, reflecting, chain, charge, wave, locked, ended, history = []
    let pulse = 0,
      timer = 0
    const left = () => hp.filter((h) => h > 0).length
    const enemy = () => (id === 1 ? [1, 0, 2].find((i) => hp[i] > 0) : hp.findIndex((h) => h > 0))
    const target = (i) => q('[data-hp="hit-' + i + '"]')
    const roster = () =>
      heroes
        .map(
          (p) =>
            '<button type="button" data-hp="choose-' +
            p.id +
            '" class="hp-portrait" aria-pressed="' +
            (id === p.id) +
            '" aria-label="试用' +
            p.name +
            '的' +
            p.weapon +
            '"><span><img src="' +
            art(p.id) +
            '" alt="">' +
            (ctx.first(p.id) ? '' : '<b>✓</b>') +
            '</span>' +
            p.name +
            '</button>',
        )
        .join('')
    function reset(next) {
      clearTimeout(timer)
      cancelAnimationFrame(pulse)
      id = +next
      trial = trials[id]
      hp = trial.hp.slice()
      moves = 0
      healing = 1
      marked = []
      burn = []
      reflecting = -1
      chain = 1
      charge = -1
      wave = 0
      ended = false
      locked = false
      history = []
      const p = find(id)
      live.style.setProperty('--hp-accent', trial.tint)
      live.style.setProperty('--hp-back', 'url("' + ctx.asset('port0.jpg') + '")')
      live.innerHTML =
        '<div class="hp-layout"><div class="hp-top"><div class="hp-hero"><img src="' +
        art(id) +
        '" alt=""><div><small>' +
        p.name +
        '　·　' +
        p.weapon +
        '</small><h2>' +
        p.skill +
        '</h2></div></div>' +
        '<div class="hp-intro"><strong>' +
        trial.name +
        '</strong><span>' +
        trial.tip +
        '</span></div>' +
        '<div class="hp-top-acts"><button type="button" class="hp-undo" data-hp="undo" disabled title="撤销上一步（Z）">撤销</button><button type="button" class="hp-reset" data-hp="reset" title="重新试炼（R）">重新试炼</button></div></div>' +
        '<div class="hp-arena">' +
        '<div class="hp-stats"><span class="hp-turns"></span><span class="hp-goal"></span></div>' +
        '<div class="hp-ground' +
        (id === 3 ? ' hp-double' : '') +
        '">' +
        hp
          .map(
            (_, i) =>
              '<button class="hp-mob" type="button" data-hp="hit-' +
              i +
              '" style="--hp-i:' +
              i +
              '">' +
              '<div class="hp-fly">' +
              sprite(i) +
              '</div><span class="hp-cross"></span><span class="hp-tag"></span><em class="hp-preview" aria-hidden="true"></em><span class="hp-hearts"></span></button>',
          )
          .join('') +
        '</div>' +
        '<div class="hp-controls"><div class="hp-what" aria-live="polite"></div><div class="hp-charge" hidden><i></i></div><button type="button" data-hp="burst" class="hp-burst" hidden></button></div>' +
        '<div class="hp-end" hidden></div></div>' +
        '<div class="hp-tray"><div class="hp-progress"></div><div class="hp-switch">' +
        roster() +
        '</div></div></div>'
      refresh()
    }
    function hint() {
      return [
        '',
        '点击金色准星，击破 3 只星雀',
        '同伴生命 ' + healing + ' / 5　·　清场并回复至 5 点',
        '选择起点，向右突刺',
        burn.length ? '下一击触发余烬，攻击其他目标' : '选择落点，让余烬波及相邻目标',
        marked.length === 2 ? '点击火印可取消标记' : '已标记 ' + marked.length + ' / 2　·　再点一次可取消',
        reflecting < 0 ? '点选蓄势的星雀，架起月镜' : '月镜就绪，点击另一只星雀',
        '当前刀伤 ' + chain + '　·　击破后下一刀更强',
        charge < 0 ? '点击星雀起剑' : '过半可横扫，蓄满伤害 3 点',
      ][id]
    }
    function clearPreview() {
      if (!hp) return
      hp.forEach((_, j) => {
        const m = target(j)
        if (!m) return
        m.classList.toggle('hp-aimed', false)
        const p = m.querySelector('.hp-preview')
        if (p) p.textContent = ''
      })
    }
    function showPreview(idx) {
      clearPreview()
      if (locked || ended || !hp) return
      const map = new Map()
      const add = (j, n, note = '') => {
        if (j < 0 || j >= hp.length || !hp[j]) return
        const prev = map.get(j) || { dmg: 0, note: '' }
        map.set(j, { dmg: prev.dmg + n, note: note || prev.note })
      }
      if (idx === 'burst') {
        if (id === 5 && marked.length === 2) {
          hp.forEach((h, j) => {
            if (!h) return
            const d = marked.includes(j) ? 2 : marked.filter((m) => Math.abs(m - j) === 1).length
            if (d) add(j, d)
          })
        } else if (id === 8) {
          if (charge < 0) {
            const e = enemy()
            if (e >= 0) map.set(e, { dmg: 0, note: '起剑' })
          } else {
            hp.forEach((h, j) => {
              if (!h) return
              if (wave >= 0.5) add(j, wave >= 1 ? 3 : 2)
              else if (j === charge) add(j, 1)
            })
          }
        }
      } else if (typeof idx === 'number' && hp[idx]) {
        if (id === 1) map.set(idx, idx === enemy() ? { dmg: 1, note: '' } : { dmg: 0, note: '偏斜' })
        else if (id === 2) {
          hp.forEach((h, j) => {
            if (h && Math.abs(j - idx) <= 1) add(j, j === idx ? 2 : 1)
          })
        } else if (id === 3) {
          for (let j = idx; j < Math.floor(idx / 3) * 3 + 3; j++) add(j, 1)
        } else if (id === 4) {
          burn.forEach((j) => add(j, 2))
          add(idx, 3)
        } else if (id === 5) {
          const next = marked.includes(idx) ? marked.filter((n) => n !== idx) : marked.length < 2 ? [...marked, idx] : marked
          hp.forEach((h, j) => {
            if (!h) return
            const d = next.includes(j) ? 2 : next.filter((m) => Math.abs(m - j) === 1).length
            if (d) add(j, d)
          })
        } else if (id === 6) {
          if (reflecting < 0) map.set(idx, { dmg: 0, note: idx === enemy() ? '架镜' : '需蓄势' })
          else if (idx !== reflecting) {
            add(reflecting, 1)
            add(idx, 1)
          }
        } else if (id === 7) add(idx, chain, hp[idx] <= chain ? '击破' : '')
        else if (id === 8) {
          if (charge < 0) map.set(idx, { dmg: 0, note: '起剑' })
          else hp.forEach((h, j) => { if (h) add(j, wave >= 0.5 ? (wave >= 1 ? 3 : 2) : j === charge ? 1 : 0) })
        }
      }
      map.forEach(({ dmg, note }, j) => {
        if (!dmg && !note) return
        const m = target(j)
        if (!m) return
        m.classList.toggle('hp-aimed', true)
        const p = m.querySelector('.hp-preview')
        if (p) p.textContent = (dmg ? '−' + dmg : '') + (dmg && note ? ' ' : '') + note
      })
    }
    function snapshot() {
      history.push({
        hp: hp.slice(),
        moves,
        healing,
        marked: marked.slice(),
        burn: burn.slice(),
        reflecting,
        chain,
      })
    }
    function undo() {
      if (locked || !history.length) return
      clearTimeout(timer)
      cancelAnimationFrame(pulse)
      const prev = history.pop()
      hp = prev.hp
      moves = prev.moves
      healing = prev.healing
      marked = prev.marked
      burn = prev.burn
      reflecting = prev.reflecting
      chain = prev.chain
      charge = -1
      wave = 0
      ended = false
      q('.hp-end').hidden = true
      ctx.sfx('tap')
      refresh()
    }
    function refresh() {
      clearPreview()
      const undoBtn = q('.hp-undo')
      if (undoBtn) undoBtn.disabled = !history.length || ended
      q('.hp-turns').textContent = '行动　' + moves + ' / ' + trial.turns
      q('.hp-goal').textContent = '星雀　' + left() + ' / ' + hp.length
      q('.hp-progress').innerHTML =
        '<b>首胜 ' +
        heroes.filter((p) => !ctx.first(p.id)).length +
        ' / ' +
        heroes.length +
        '</b><small>' +
        (ctx.first(id) ? '契约信 +1 · 经验 +50' : '本次试炼已获奖励') +
        '</small>'
      hp.forEach((h, i) => {
        const m = target(i),
          glow = enemy() === i
        let tag = ''
        if (id === 1 && glow) tag = '弱点'
        if (id === 3 && h && (i % 3 === 0 || hp[i - 1] === 0)) tag = '起点'
        if (id === 4 && burn.includes(i)) tag = '灼烧'
        if (id === 5 && marked.includes(i)) tag = '火印'
        if (id === 6) {
          if (reflecting < 0 && glow) tag = '蓄势'
          if (reflecting === i) tag = '月镜'
        }
        if (id === 7 && h <= chain) tag = '可斩'
        if (id === 8 && i === charge) tag = '锁定'
        m.disabled = !h
        m.classList.toggle('hp-dead', !h)
        m.classList.toggle('hp-bright', !!tag && !!h)
        m.querySelector('.hp-tag').textContent = tag
        m.setAttribute('aria-label', i + 1 + '号星雀　' + h + '点生命　' + tag)
        m.querySelector('.hp-hearts').innerHTML =
          '<i></i>'.repeat(h) + '<i class="hp-gone"></i>'.repeat(trial.hp[i] - h)
      })
      const burst = q('.hp-burst')
      burst.hidden = !(id === 5 || id === 8)
      burst.disabled = id === 5 && marked.length !== 2
      burst.textContent = id === 5 ? '引爆火印' : charge < 0 ? '开始蓄力' : '挥剑斩击'
      q('.hp-charge').hidden = charge < 0
      q('.hp-what').textContent = hint()
    }
    function weapon(i) {
      const b = target(i).getBoundingClientRect()
      ctx.weaponFx(id, b.left + b.width / 2, b.top + b.height / 2)
    }
    function animate(i, text, cls = '') {
      const m = target(i)
      const f = document.createElement('b')
      f.className = 'hp-float ' + cls
      f.textContent = text
      const b = m.getBoundingClientRect(),
        a = q('.hp-arena').getBoundingClientRect()
      f.style.left = b.left - a.left + b.width / 2 + 'px'
      f.style.top = b.top - a.top + b.height * 0.23 + 'px'
      q('.hp-arena').append(f)
      f.onanimationend = () => f.remove()
      m.querySelector('.hp-fly').animate(
        [
          { filter: 'brightness(2.0)', transform: 'scale(.85)' },
          { filter: 'brightness(1)', transform: 'scale(1)' },
        ],
        { duration: 260 },
      )
    }
    function damage(i, v) {
      if (!hp[i]) return
      hp[i] = Math.max(0, hp[i] - v)
      animate(i, '−' + v)
    }
    function finish(won) {
      if (ended) return
      ended = true
      const reward = won && ctx.first(id)
      if (reward) ctx.won(id)
      ctx.sfx(won ? 'win' : 'hit')
      const p = find(id),
        next = heroes.find((a) => ctx.first(a.id) && a.id !== id) || find((id % 8) + 1)
      q('.hp-switch').innerHTML = roster()
      refresh()
      const end = q('.hp-end')
      end.hidden = false
      end.innerHTML =
        '<div class="hp-verdict"><small>' +
        p.name +
        '　/　' +
        trial.name +
        '　·　' +
        moves +
        ' 次行动</small><h2>' +
        (won ? '试炼通过' : '再试一次') +
        '</h2>' +
        '<p>' +
        (reward
          ? '首胜奖励　契约信 +1　经验 +50'
          : won
            ? '已完成本场练习，试试另一种武器。'
            : {
                2: '回潮时尽量同时击中更多星雀。',
                5: '把火印留在两侧，中间的星雀会承受双倍溅射。',
                6: '先反射给中间的星雀，留下最后一次反射的目标。',
                7: '从右边的目标和中间比较，看谁的生命值最低。',
              }[id] || trial.tip) +
        '</p>' +
        '<div><button type="button" data-hp="reset">重新挑战</button><button type="button" data-hp="choose-' +
        next.id +
        '">试用' +
        next.name +
        '</button></div></div>'
    }
    function resolveWeapon(index) {
      const plan=globalThis.StarportRules?.('trial.weapon',{
        id,index,enemy:enemy(),hp,healing,chain,burn,marked,reflecting,wave,
      })
      if(!plan)return false
      for(const [target,amount] of plan.hits)damage(target,amount)
      if(plan.miss)animate(index,'偏斜','hp-support')
      healing=plan.healing
      chain=plan.chain
      burn=plan.burn
      if(id===6)reflecting=-1
      if(id===8){
        cancelAnimationFrame(pulse)
        charge=-1
        wave=0
      }
      return true
    }
    function turn(i) {
      if (locked || ended) return
      if (i < 0 || !hp[i]) return
      if (id === 5) {
        if (marked.includes(i)) marked = marked.filter((n) => n !== i)
        else if (marked.length < 2) marked.push(i)
        else {
          ctx.toast('已选两枚火印，点击「引爆火印」')
          return
        }
        ctx.sfx('magic')
        refresh()
        return
      }
      if (id === 6 && reflecting < 0) {
        if (i !== enemy()) {
          ctx.toast('先瞄准标有「蓄势」的星雀')
          return
        }
        snapshot()
        reflecting = i
        ctx.sfx('magic')
        refresh()
        animate(i, '月镜', 'hp-support')
        return
      }
      if (id === 8 && charge < 0) {
        ctx.sfx('magic')
        charge = i
        refresh()
        const start = performance.now()
        const fill = q('.hp-charge i')
        const step = (now) => {
          wave = Math.min(1, (now - start) / 1150)
          fill.style.transform = 'scaleX(' + wave + ')'
          if (wave < 1) pulse = requestAnimationFrame(step)
          else q('.hp-what').textContent = '蓄力已满　·　点击释放全场斩击'
        }
        pulse = requestAnimationFrame(step)
        return
      }
      if (id === 6 && i === reflecting) {
        ctx.toast('选择另一只星雀来承受反射')
        return
      }
      snapshot()
      if (id === 8) i = charge
      weapon(i)
      ctx.sfx('weapon'+id)
      if(resolveWeapon(i))return settle()
      if (id === 1) {
        if (i === enemy()) damage(i, 1)
        else animate(i, '偏斜', 'hp-support')
      } else if (id === 2) {
        const count = hp.filter((h, j) => h && Math.abs(j - i) <= 1).length
        healing = Math.min(5, healing + count)
        hp.forEach((_, j) => {
          if (Math.abs(j - i) <= 1) damage(j, j === i ? 2 : 1)
        })
      } else if (id === 3) {
        for (let j = i; j < Math.floor(i / 3) * 3 + 3; j++) damage(j, 1)
      } else if (id === 4) {
        burn.forEach((j) => damage(j, 2))
        damage(i, 3)
        burn = [i - 1, i + 1].filter((j) => hp[j] > 0)
      } else if (id === 6) {
        damage(reflecting, 1)
        damage(i, 1)
        reflecting = -1
      } else if (id === 7) {
        damage(i, chain)
        if (!hp[i]) chain++
      } else if (id === 8) {
        cancelAnimationFrame(pulse)
        if (wave >= 0.5) hp.forEach((_, j) => damage(j, wave === 1 ? 3 : 2))
        else damage(i, 1)
        charge = -1
        wave = 0
      }
      settle()
    }
    function settle() {
      moves++
      refresh()
      // Pause very briefly so that each attack reads before the next command.
      locked = true
      const outcome = globalThis.StarportRules?.('trial.result',{id,left:left(),moves,limit:trial.turns,healing})
      const clear = !left(),
        won = outcome?.won ?? (clear && (id !== 2 || healing >= 5))
      timer = setTimeout(
        () => {
          if (outcome?.end ?? (clear || moves >= trial.turns || ([5,6].includes(id) && left() < 2))) finish(won)
          else locked = false
        },
        clear ? 560 : 215,
      )
    }
    function click(e) {
      const b = e.target.closest('[data-hp]')
      if (!b || b.disabled) return
      e.stopPropagation()
      const [verb, arg] = b.dataset.hp.split('-')
      if (verb === 'reset') reset(id)
      if (verb === 'undo') undo()
      if (verb === 'choose') reset(+arg)
      if (verb === 'hit') turn(+arg)
      if (verb === 'burst' && !ended && !locked) {
        if (id === 8) turn(charge < 0 ? enemy() : charge)
        if (id === 5 && marked.length === 2) {
          snapshot()
          weapon(marked[0])
          weapon(marked[1])
          ctx.sfx('weapon'+id)
          if(!resolveWeapon(marked[0]))hp.forEach((_, j) =>
            damage(j, marked.includes(j) ? 2 : marked.filter((i) => Math.abs(i - j) === 1).length),
          )
          marked = []
          settle()
        }
      }
    }
    function over(e) {
      const b = e.target?.closest?.('[data-hp]')
      if (!b || b.disabled) return clearPreview()
      const [verb, arg] = (b.dataset?.hp || '').split('-')
      if (verb === 'hit') showPreview(+arg)
      else if (verb === 'burst') showPreview('burst')
      else clearPreview()
    }
    function keydown(e) {
      if (
        e.repeat ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.isComposing ||
        document.querySelector?.('dialog[open]')
      )
        return
      const k = e.key.toLowerCase()
      if (k === 'z' || e.key === 'Backspace') {
        if (history.length && !locked) {
          e.preventDefault()
          undo()
        }
        return
      }
      if (k === 'r') {
        e.preventDefault()
        reset(id)
        return
      }
      if (ended || locked) return
      if (/^[1-6]$/.test(k)) {
        const idx = +k - 1
        if (hp[idx]) {
          e.preventDefault()
          turn(idx)
        }
        return
      }
      if (e.key === ' ' && !e.target?.closest?.('button')) {
        if (id === 8 || (id === 5 && marked.length === 2)) {
          e.preventDefault()
          const burst = q('.hp-burst')
          if (burst && !burst.disabled) click({ target: { closest: () => ({ dataset: { hp: 'burst' }, disabled: false }) }, stopPropagation() {} })
        }
        return
      }
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) {
        const alive = hp.map((h, i) => (h ? i : -1)).filter((i) => i >= 0)
        if (!alive.length) return
        e.preventDefault()
        const active = document.activeElement?.dataset?.hp
        const cur = active?.startsWith('hit-') ? +active.slice(4) : -1
        let next = alive[0]
        if (cur >= 0) {
          if (id === 3 && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
            const alt = cur >= 3 ? cur - 3 : cur + 3
            if (hp[alt]) next = alt
            else next = alive[(alive.indexOf(cur) + (e.key === 'ArrowDown' ? 1 : alive.length - 1)) % alive.length]
          } else {
            const step = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : alive.length - 1
            next = alive[(Math.max(0, alive.indexOf(cur)) + step) % alive.length]
          }
        }
        const btn = target(next)
        btn?.focus?.({ preventScroll: true })
        showPreview(next)
      }
    }
    live.addEventListener('click', click)
    live.addEventListener('pointerover', over)
    live.addEventListener('focusin', over)
    live.addEventListener('pointerleave', clearPreview)
    live.addEventListener('focusout', clearPreview)
    window.addEventListener?.('keydown', keydown)
    reset(ctx.id || 1)
    return () => {
      window.removeEventListener?.('keydown', keydown)
      live.removeEventListener?.('click', click)
      live.removeEventListener?.('pointerover', over)
      live.removeEventListener?.('focusin', over)
      live.removeEventListener?.('pointerleave', clearPreview)
      live.removeEventListener?.('focusout', clearPreview)
      clearTimeout(timer)
      cancelAnimationFrame(pulse)
      live.remove()
    }
  }
  window.mountPractice = mountPractice
})()
