// 离线存档只处理数据。读入、预览、核对均不写入当前进度，也不调用奖励逻辑。
import { enemyRecipe, isMaster } from './routes'
import { energy, validEnergy } from './energy'
import { roundConsistent } from './round'
import { validTrace } from './trace'
import { validDuet,validSongs } from './duet'
import { validEncores } from './encore'
import { validHome, readHome, skillKey } from './homeward'
import { keepsake } from './keepsake'
import { cards as catalog } from './catalog'
import { deckUnlocks as decks, validMix, sameMix } from './weave'
;(() => {
  'use strict'
  const maxBytes = 1024 * 1024
  const host = window
  const format = 'scarlet-save'
  const names = ['', '紫弦', '璃歌', '绯雪']
  const endings = [[], [11, 12, 16, 17, 21, 22], [33, 34], [39, 40]]
  const openings = [0, 3, 30, 36]
  const morning = { 33: '舞台', 34: '盐泉', 39: '烟花', 40: '月见' }
  const loot = [[], ['item'], ['shell', 'protect'], ['first', 'rope']]
  const venues = [
    [8, 12],
    [13, 17],
    [18, 25],
    [32, 35],
    [38, 41],
  ]
  const rank = ['', 'SSR', 'SSR', 'SSR', 'UR', 'SR', 'SR', 'SR', 'SR']
  const baseMaps = 'runs battles dawns visits trained endings bonds xp moves viewed branches outfits letters lastNote'
  const reserveCards = { 4: 'h44', 5: 'h54', 6: 'h62', 7: 'h74', 8: 'h84' }
  const collections = { logbook: [64, '目标奖励'], cinema: [64, '短片'], puzzles: [18, '残局'] }
  const own = (x, k) => Object.prototype.hasOwnProperty.call(x, k)
  const record = (x) => !!x && typeof x === 'object' && !Array.isArray(x)
  const int = (x, min = 0, max = Number.MAX_SAFE_INTEGER - 1) => Number.isSafeInteger(x) && x >= min && x <= max
  const bool = (x) => typeof x === 'boolean'
  const list = (x, n) => Array.isArray(x) && x.length <= n
  const unique = (x) => new Set(x).size === x.length
  const count = (o) => Object.values(o || {}).filter(Boolean).length
  function requireData(test, message = '存档内容不完整或格式不正确') {
    if (!test) throw new Error(message)
  }
  function size(text) {
    requireData(typeof text === 'string' && text.length, '请选择有效的存档文件')
    const tooBig = '存档超过 1 MB，请选择游戏导出的文件'
    requireData(text.length <= maxBytes, tooBig)
    let bytes = 0
    for (const c of text) {
      const n = c.codePointAt(0)
      bytes += n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4
      requireData(bytes <= maxBytes, tooBig)
    }
    return text
  }
  // JSON.parse 遇到同名字段会取最后一个。对照原文中字符串以外的冒号数，拒绝含糊的存档。
  function fieldCount(text) {
    let n = 0,
      quoted = false
    for (let i = 0; i < text.length; i++) {
      if (quoted && text[i] === '\\') i++
      else if (text[i] === '"') quoted = !quoted
      else if (!quoted && text[i] === ':') n++
    }
    return n
  }
  // 每次都重建普通对象。键只使用游戏里的标识符，禁止原型键、HTML 及可执行地址。
  function clean(x, counter, depth = 0) {
    requireData(depth <= 16, '存档层级异常')
    if (typeof x === 'string') {
      requireData(
        x.length <= 768 &&
          !/[<>&\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]|(?:java|vb)script\s*:|data\s*:|\bon[a-z]+\s*=|\b(?:alert|eval|Function)\s*\(/i.test(
            x,
          ),
        '存档包含异常文字，已停止导入',
      )
      return x
    }
    if (Array.isArray(x)) {
      requireData(x.length <= 1024, '存档列表过长')
      return x.map((v) => clean(v, counter, depth + 1))
    }
    if (record(x)) {
      const out = {}
      const keys = Object.keys(x)
      requireData(keys.length <= 128, '存档字段过多')
      counter.fields += keys.length
      for (const k of keys) {
        requireData(
          /^[a-zA-Z0-9-]{1,48}$/.test(k) && k !== 'prototype' && k !== 'toJSON' && !own(Object.prototype, k),
          '存档包含不支持的字段名',
        )
        out[k] = clean(x[k], counter, depth + 1)
      }
      return out
    }
    requireData(x === null || bool(x) || Number.isFinite(x))
    return x
  }
  function shape(o, keys) {
    requireData(record(o))
    const known = keys.split(' ')
    requireData(
      Object.keys(o).every((k) => known.includes(k)),
      '存档含当前版本不认识的字段，请使用导出时的游戏版本',
    )
  }
  function map(o, max, check, min = 1) {
    requireData(record(o))
    for (const [k, v] of Object.entries(o)) {
      requireData(String(+k) === k && int(+k, min, max), '存档中的编号无效')
      check(v, +k)
    }
  }
  function pool(s) {
    const fail = '召唤记录或契约信余额无效'
    shape(s, 'tickets owned copies draws rates srStreak noUR history quick')
    requireData(
      int(s.tickets) &&
        int(s.draws) &&
        list(s.owned, 8) &&
        unique(s.owned) &&
        s.owned.includes(1) &&
        s.owned.includes(2) &&
        s.owned.every((id) => int(id, 1, 8)),
      fail,
    )
    map(s.copies, 8, (n, id) => requireData(s.owned.includes(id) && int(n, 0, s.draws), fail))
    requireData(Object.values(s.copies).reduce((sum, n) => sum + n, 0) <= s.draws, fail)
    requireData(
      int(s.srStreak, 0, Math.min(s.draws, 9)) &&
        int(s.noUR, s.srStreak, Math.min(s.draws, 19)) &&
        list(s.history, 40) &&
        s.history.length === Math.min(40, s.draws),
      fail,
    )
    if (own(s, 'quick')) requireData(bool(s.quick), fail)
    shape(s.rates, 'UR SSR SR')
    const rates = ['UR', 'SSR', 'SR'].map((k) => s.rates[k])
    requireData(
      rates.every((n) => Number.isFinite(n) && n >= 0 && n <= 100 && Math.abs(n * 100 - Math.round(n * 100)) < 1e-7) &&
        Math.abs(rates[0] + rates[1] + rates[2] - 100) < 1e-7,
      '召唤概率无效',
    )
    s.history.forEach((item, i) => {
      shape(item, 'id rank fresh no pity')
      requireData(
        s.owned.includes(item.id) &&
          item.rank === rank[item.id] &&
          bool(item.fresh) &&
          item.no === s.draws - i &&
          item.no >= 1 &&
          (!own(item, 'pity') || (item.pity === 'UR' && item.rank === 'UR') || (item.pity === 'SSR+' && item.rank !== 'SR')),
        fail,
      )
      if (i <= s.srStreak) requireData(i < s.srStreak ? item.rank === 'SR' : item.rank !== 'SR', fail)
      if (i <= s.noUR) requireData(i < s.noUR ? item.rank !== 'UR' : item.rank === 'UR', fail)
    })
  }
  const look = (id, key) => key === 'field' || key === 'night' || (id === 1 && key === 'gala')
  const pageOwner = (n) => (int(n, 3, 25) && n !== 4 ? 1 : n === 30 || int(n, 32, 35) ? 2 : n === 36 || int(n, 38, 41) ? 3 : 0)
  const venueOf = (page) => venues.find(([lo, hi]) => int(page, lo, hi))?.[0] || 0
  const storyError = '主线存档的角色、分支或剧情位置无效'
  function note(n, id) {
    shape(n, 'look route')
    requireData(look(id, n.look) && int(n.route, 0, 1), storyError)
  }
  function flags(f, id, last) {
    const allowed = {
      item: ['灯', '曲'],
      shell: ['蓝', '白'],
      protect: ['护琴', '护她'],
      first: ['左', '右'],
      rope: ['连', '断'],
      e: [morning[last]],
    }
    shape(f, ['', 'item', 'shell protect e', 'first rope e'][id])
    for (const [key, v] of Object.entries(f)) requireData(allowed[key].includes(v), storyError)
  }
  function picks(o, id) {
    map(o, 40, (v, k) => requireData([14, 15, 23, 34, 40].includes(k) && pageOwner(k) === id && int(v, 0, 1), storyError))
  }
  function snapshot(v, id, page, battles) {
    requireData(
      record(v) && int(id, 1, 3) && v.id === id && int(v.support, 0, 8) && (v.last === 0 || endings[id].includes(v.last)),
      storyError,
    )
    // 战后的节点可以直接回溯。缺少首胜记录时，从这里达成结局会产生无法再次读入的存档。
    requireData(pageOwner(page) === id && (page === openings[id] || battles[id]), storyError)
    requireData(v.venue === venueOf(page) && v.support !== id, storyError)
    if (endings[id].includes(page)) requireData(v.last === page, storyError)
    else if ([23, 24, 25].includes(page)) requireData(v.last === 22, storyError)
    else if ([35, 41].includes(page)) requireData(v.last, storyError)
    else requireData(v.last === 0, storyError)
    flags(v.flags, id, v.last)
    if (page === 5 || page === 6) requireData(v.flags.item === (page === 5 ? '灯' : '曲'), storyError)
    if (v.echo != null) note(v.echo, id)
    if (v.heard != null) note(v.heard, id)
  }
  function story(st) {
    const usual = 'id venue support last flags echo heard'
    map(st.visits, 41, (v, page) => {
      shape(v, usual)
      snapshot(v, pageOwner(page), page, st.battles)
    })
    map(st.endings, 40, (v, k) => {
      shape(v, usual + ' page picked')
      const id = pageOwner(k)
      snapshot(v, id, v.page, st.battles)
      // 兼容直接记录结局编号的快照。北塔的 22 可在 24 或 25 收尾，璃歌和绯雪各共用一页次日对白。
      const finished = v.page === k || [24, 25, 35, 41].includes(v.page)
      requireData(v.last === k && finished && v.venue === venueOf(k) && st.dawns[id], storyError)
      picks(v.picked, id)
    })
    map(st.moves, 3, (k, id) => requireData(endings[id].includes(k) && st.endings[k], storyError))
    map(st.runs, 3, (v, id) => {
      shape(v, usual + ' page pos phase picked history lastActions fresh firstMorning newEnd replay')
      snapshot(v, id, v.page, st.battles)
      requireData(int(v.pos, 0, 512) && ['read', 'prep', 'battle', 'reward', 'assist', 'end'].includes(v.phase), storyError)
      for (const k of ['fresh', 'firstMorning', 'newEnd', 'replay']) if (own(v, k)) requireData(bool(v[k]), storyError)
      picks(v.picked, id)
      if (own(v, 'lastActions')) picks(v.lastActions, id)
      requireData(
        list(v.history, 125) &&
          v.history.every(
            (row) => list(row, 2) && row.length === 2 && row.every((t) => typeof t === 'string' && !/["'=\\]/.test(t)),
          ),
        storyError,
      )
      if (['battle', 'reward'].includes(v.phase))
        requireData(v.support && v.support !== id && st.pool.owned.includes(v.support), storyError)
      if (['prep', 'battle', 'reward'].includes(v.phase)) requireData(v.page === openings[id], storyError)
      if (['assist', 'end'].includes(v.phase))
        requireData(v.last && v.venue && [11, 12, 16, 17, 21, 24, 25, 35, 41].includes(v.page), storyError)
      if (v.phase === 'end') requireData(st.endings[v.last], storyError)
      if (v.phase === 'reward') requireData(st.battles[id] && loot[id].every((key) => own(v.flags, key)), storyError)
    })
    requireData(record(st.branches), storyError)
    for (const [k, v] of Object.entries(st.branches)) {
      requireData(bool(v), storyError)
      if (/^p(?:14|15|23|34|40)-[01]$/.test(k)) continue
      const [from, to] = k.split('-').map(Number)
      requireData(k === from + '-' + to && pageOwner(from) && pageOwner(from) === pageOwner(to), storyError)
    }
    map(st.outfits, 3, (key, id) => requireData(look(id, key), '装扮记录无效'))
    requireData(record(st.letters))
    for (const [k, v] of Object.entries(st.letters)) {
      const [id, key] = k.split('-')
      requireData(/^[123]-(field|night|gala)-[01]$/.test(k) && look(+id, key) && bool(v), '私笺记录无效')
    }
    map(st.lastNote, 3, (n, id) => {
      if (n !== null) note(n, id)
    })
  }
  function night(st) {
    const error = '夜游邀约的角色或剧情位置无效'
    function scene(r, id) {
      shape(r, 'v look note move flag chapter line a b play touch done')
      requireData(
        r.v === 1 &&
          look(id, r.look) &&
          (r.note === '' || (typeof r.note === 'string' && /[01]$/.test(r.note) && look(id, r.note.slice(0, -1)))) &&
          (r.move === 0 || endings[id].includes(r.move)) &&
          ['', '灯', '曲', '蓝', '白', '连', '断'].includes(r.flag) &&
          int(r.chapter, 0, 3) &&
          int(r.line, 0, 512) &&
          int(r.a, 0, 1) &&
          int(r.b, 0, 2) &&
          bool(r.done),
        error,
      )
      requireData(
        r.touch == null || (list(r.touch, 2) && r.touch.length === 2 && int(r.touch[0], 0, 1) && int(r.touch[1], 0, 512)),
        error,
      )
      const p = r.play
      shape(p, 'step wrong help turns error')
      requireData(
        int(p.step, 0, [0, 7, 4, 0][id]) &&
          int(p.wrong) &&
          bool(p.help) &&
          (!own(p, 'turns') || int(p.turns)) &&
          (!own(p, 'error') || bool(p.error)),
        error,
      )
    }
    map(st.afterhours, 3, (slot, id) => {
      shape(slot, 'run album latest')
      if (slot.run != null) scene(slot.run, id)
      map(
        slot.album,
        2,
        (entry, n) => {
          scene(entry, id)
          requireData(entry.b === n && entry.chapter === 3 && !entry.done, error)
        },
        0,
      )
      if (own(slot, 'latest')) requireData(int(slot.latest, 0, 2) && slot.album[slot.latest], error)
      if (slot.run?.done) requireData(slot.run.chapter === 3 && slot.album[slot.run.b], error)
    })
  }
  // Canonical opponent recipes come from routes.ts, not from imported data.
  function expedition(st) {
    const { campaign: p, pool: { owned, copies }, endings, trained, xp } = st
    const error = '远征战局或队伍记录无效，现有进度未改动'
    const check = (condition) => requireData(condition, error)
    function loadout(s, active) {
      check(list(s.team, 2) && s.team.length === 2 && unique(s.team) && s.team.every((id) => owned.includes(id)))
      check(typeof s.deck === 'string' && own(decks, s.deck) && decks[s.deck] <= p.cleared)
      if (own(s, 'relic')) check(Object.values(endings).some((entry) => entry.venue === s.relic))
      if (own(s, 'duet')) check(!own(s,'relic')&&!own(s,'reserve')&&validDuet(st,s.duet,s.team))
      if (own(s, 'reserve')) {
        const id = s.reserve
        check(
          int(id, 4, 8) &&
            !own(s, 'relic') &&
            p.cleared >= 5 &&
            owned.includes(id) &&
            !s.team.includes(id) &&
            (trained[id] || (xp[id] || 0) + 30 * (copies[id] || 0) >= 100),
        )
      }
      if (own(s, 'tactics'))
        map(s.tactics, 3, (key, id) => check((active ? s.team : owned).includes(id) && skillKey(key) &&
          (key==='echo'||key==='vow'||readHome(st,id,key))))
    }
    shape(p, 'cleared team deck mix battle sequence tactics earned relic reserve duet trophies trim seals notes')
    check(int(p.cleared, 0, 30) && (!own(p, 'sequence') || int(p.sequence)))
    loadout(p, false)
    check(keepsake.valid(p))
    if (own(p, 'trophies')) check(list(p.trophies,6) && unique(p.trophies) && p.trophies.every(n=>isMaster(n)&&n<=p.cleared))
    if (own(p, 'trim')) check(isMaster(p.trim) && p.trophies?.includes(p.trim))
    if (own(p, 'earned'))
      check(list(p.earned,12)&&unique(p.earned)&&p.earned.every(x=>typeof x==='string'&&/^s[123][evab]$/.test(x)&&
        (/[ev]$/.test(x)||readHome(st,+x[1],x[2]==='a'?'arc':'bay'))))
    const b = p.battle
    if (b == null) {
      if (own(p, 'mix')) check(validMix(p.deck, p.mix, p.cleared))
      return
    }
    shape(
      b,
      'version stageId team deck mix seed sequence startCleared round winner bonus log trace player enemy turn phase roundWinner reason swapped enemySwapped intent tactics relic reserve duet' +
        (b?.version === 3 ? ' master overkill' : ''),
    )
    loadout(b, true)
    check(b.duet===p.duet)
    check(sameMix(p, b))
    check(
      (b.version === 1 || (b.version === 2 && b.stageId >= energy.unlock) ||
        (b.version === 3 && b.master === true && isMaster(b.stageId) && p.cleared >= b.stageId)) &&
        int(b.stageId, 1, Math.min(p.cleared + 1, 30)) &&
        int(b.seed, 0, 4294967295) &&
        (!own(b, 'sequence') || int(b.sequence)) &&
        (b.sequence ?? 0) === (p.sequence ?? 0) &&
        (!own(b, 'startCleared') || b.startCleared === p.cleared) &&
        int(b.round, 1, 3) &&
        int(b.turn, 1, 4) &&
        int(b.bonus, 0, 2) &&
        bool(b.swapped) &&
        bool(b.enemySwapped) &&
        list(b.log, 28) &&
        b.log.every((v) => typeof v === 'string' && v.length <= 128 && !/["'=\\]/.test(v)),
    )
    const fourth = b.duet ? 'pair'+b.duet : b.relic ? 'r' + b.relic : b.reserve ? reserveCards[b.reserve] : b.deck + 3
    const playerCards = b.team
      .flatMap((id) =>
        [1, 2, 3, 4, 5].map((n) =>
          n === 4 && b.tactics?.[id] ? 's' + id + b.tactics[id][0] : 'h' + id + n,
        ),
      )
      .concat(b.mix ?? [b.deck + 0, b.deck + 1, b.deck + 2], fourth)
    for (const side of [b.player, b.enemy]) {
      shape(side, 'wins hp maxHp charge shield last hand pile used' + (b.version >= 2 ? ' energy' : ''))
      check(
        int(side.wins, 0, 2) &&
          int(side.hp, 0, 26) &&
          side.maxHp === 26 &&
          int(side.charge, 0, 10) &&
          int(side.shield, 0, 60) &&
          ['', '水', '火', '风', '光', '月'].includes(side.last) &&
          list(side.hand, 6) &&
          list(side.pile, 8) &&
          list(side.used, 12),
      )
      // Initial energy is zero. No one can spend until the third play.
      // Both swapping and passing preserve this value.
      if (b.version >= 2) check(validEnergy(side.energy,side.used.length))
      const cards = side.hand.concat(side.pile, side.used)
      check(cards.length === 14 && cards.every((x) => typeof x === 'string'))
      if (side === b.player) check(unique(cards) && cards.every((c) => playerCards.includes(c)))
      else {
        const expected = enemyRecipe(b.stageId,b.version===3).sort()
        check(cards.sort().every((id, i) => id === expected[i]))
      }
    }
    const a = b.player,
      e = b.enemy,
      wins = a.wins + e.wins
    check(a.hand.length === e.hand.length && a.used.length === e.used.length)
    if (b.version === 3 && !a.hp && !e.hp) {
      shape(b.overkill,'player enemy')
      const x=b.overkill
      check(int(x.player,0,60) && int(x.enemy,0,60))
    } else check(!own(b,'overkill') && b.reason!=='溢伤领先')
    check(roundConsistent(b) && validTrace(b,playerCards,catalog))
    if (b.phase === 'play') {
      check(
        b.reason === '' &&
          b.roundWinner === null &&
          b.winner === null &&
          wins === b.round - 1 &&
          Math.max(a.wins, e.wins) < 2 &&
          a.hp &&
          e.hp &&
          a.hand.length > 4 - b.turn &&
          e.hand.includes(b.intent),
      )
    } else {
      check(
        ['round', 'done'].includes(b.phase) &&
          ['player', 'enemy'].includes(b.roundWinner) &&
          b[b.roundWinner].wins &&
          wins === b.round &&
          b.intent === null &&
          ['同分我方胜', '溢伤领先', '护盾领先', '生命归零', '生命领先', '敌方让局', '我方让局'].includes(b.reason),
      )
      if (b.phase === 'done') check(b.winner === b.roundWinner && b[b.winner].wins === 2)
      else check(b.winner === null && Math.max(a.wins, e.wins) < 2)
    }
  }

  // This is the complete, versioned snapshot. Never silently drop a field on restore.
  function validateRaid(c) {
    const ids = {crusadeRoster:20, owned:20, squad:20, cleared:12, wearStrip:20, tamedBosses:12, completedTrysts:20}
    const counters = ['draws','srStreak','noUR','commanderXp','gifts','abyssClears']
    const flags = ['reviewUnlocked','hardMode','liteFx']
    const code = v => typeof v==='string' && /^[a-zA-Z0-9_-]{1,64}$/.test(v)
    const fail = '讨伐存档不完整或包含无效数据，未替换进度'
    shape(c, 'v starterId xp bonds copies stars outfits videos relics equippedRelics wardrobe3d abyssAffix seenTips '+
      [...Object.keys(ids),...counters,...flags].join(' '))
    requireData(c.v===1 && int(c.starterId,0,20) && flags.every(k=>bool(c[k])) && counters.every(k=>int(c[k])) && code(c.abyssAffix),fail)
    requireData(c.srStreak<10 && c.noUR<20,fail)
    for (const [k,hi] of Object.entries(ids)) {
      requireData(list(c[k],k==='squad'?3:hi) && unique(c[k]) && c[k].every(id=>int(id,1,hi)),fail)
    }
    for (const k of ['xp','bonds','copies']) map(c[k],20,v=>requireData(int(v),fail))
    map(c.stars,12,v=>requireData(int(v,1,3),fail))
    map(c.wardrobe3d,4,v=>requireData(code(v),fail))
    for (const k of ['outfits','videos','seenTips','relics']) {
      requireData(list(c[k],128) && unique(c[k]) && c[k].every(v=>typeof v==='string' &&
        (k==='outfits'?/^boudoir([1-4]|9|1[0-6])\.webp$/.test(v):k==='videos'?/^v[1-6]$/.test(v):code(v))),fail)
    }
    map(c.equippedRelics,20,v=>requireData(c.relics.includes(v),fail))
    requireData(unique(Object.values(c.equippedRelics)),fail)
  }
  function validate(st, warnings) {
    shape(st, 'v crusade pool featured music quiet sound campaign patrol duels harbor afterhours chords encores homeward formations ' + Object.keys(collections).join(' ') + ' ' + baseMaps)
    requireData(st.v === 2, '不支持此存档版本，请使用导出时的游戏版本')
    if (own(st, "crusade")) validateRaid(st.crusade)
    pool(st.pool)
    for (const k of baseMaps.split(' ')) if (!own(st, k)) st[k] = {}
    if (!own(st, 'music')) st.music = true
    if (!own(st, 'quiet')) st.quiet = false
    requireData(bool(st.music) && bool(st.quiet) && (!own(st, 'featured') || int(st.featured, 1, 3)), '大厅角色或游戏设置无效')
    if (own(st, 'sound')) {
      shape(st.sound, 'music effects')
      requireData(
        [st.sound.music, st.sound.effects].every((n) => Number.isFinite(n) && n >= 0 && n <= 1),
        '音量设置无效',
      )
    }
    for (const k of ['battles', 'dawns', 'viewed']) map(st[k], k === 'viewed' ? 64 : 3, (v) => requireData(bool(v)))
    // 两个版本的武器试炼都用数字 1 记录首胜。不能在导出时重置这份领奖记录。
    map(st.trained, 8, (v) => requireData(bool(v) || int(v, 0, 1)))
    for (const k of ['bonds', 'xp']) map(st[k], 8, (n) => requireData(int(n), '伙伴等级或好感记录无效'))
    for (const [k, [max, label]] of Object.entries(collections))
      if (own(st, k)) {
        requireData(list(st[k], 1024) && st[k].every((n) => int(n, 1, max)), label + '编号无效')
        if (!unique(st[k])) {
          st[k] = [...new Set(st[k])]
          warnings.push('已合并重复的' + label + '记录。')
        }
      }
    story(st)
    if (own(st, 'afterhours')) night(st)
    if (own(st, 'chords')) requireData(validSongs(st),'合奏曲目与已结识伙伴或邀约进度不符')
    if (own(st, 'encores')) requireData(validEncores(st),'合奏挑战记录与已收录的尾声不符')
    if (own(st,'homeward')) requireData(validHome(st,catalog),'归航邀约的出牌、赴约记录与进度不符')
    if (own(st, 'campaign')) expedition(st)
    if (own(st,'formations')) requireData(st.campaign && host.Campaign?.formation?.valid(st),'阵容册与已拥有的角色或解锁条件不符')
    if (own(st, 'patrol')) {
      requireData(st.campaign && host.Campaign?.watchbook.valid(st), '巡夜路线、灯藏或战斗记录与进度不符')
    }
    if (own(st, 'harbor')) {
      requireData(st.campaign && host.Campaign?.harbor.valid(st), '双灯守港的航线、阵容或战报与进度不符')
    }
    if (own(st, 'duels')) {
      requireData(st.campaign && host.Campaign?.league.valid(st), '牌会战绩、争牌选择或对局记录与进度不符')
    }
    if (st.logbook) {
      const receipts = new Set(st.logbook)
      requireData(st.logbook.filter(id => id >= 31 && id <= 33).length <= 1, '手账只能佩戴一枚胸针')
      for (let i = 0; i < 6; i++) {
        const a = receipts.has(41 + i * 2), b = receipts.has(42 + i * 2)
        if (a || b) requireData(a !== b && st.campaign?.cleared >= (i + 1) * 5, '战地回信与远征进度不符')
      }
    }
  }

  // 检查复制或传输中的意外改动。离线文件没有私钥，此校验不能证明来源。
  function checkValue(st) {
    const data = JSON.stringify(st)
    let a = 1,
      b = 0
    for (let i = 0; i < data.length; i++) {
      a = (a + data.charCodeAt(i)) % 65521
      b = (b + a) % 65521
    }
    return (b * 65536 + a).toString(16).padStart(8, '0')
  }
  function read(text) {
    const raw = size(text).trim()
    let parsed
    try {
      parsed = JSON.parse(raw)
    } catch {
      throw new Error('存档不是完整的 JSON 文件，请重新导出')
    }
    const counter = { fields: 0 }
    const doc = clean(parsed, counter),
      warnings = []
    requireData(counter.fields === fieldCount(raw), '存档包含重复字段，请重新导出')
    requireData(record(doc))
    let st = doc
    if (own(doc, 'format') || own(doc, 'version')) {
      shape(doc, 'format version state check')
      requireData(doc.format === format && doc.version === 1 && record(doc.state), '无法识别此存档格式或版本')
      st = doc.state
      requireData(doc.check === checkValue(st), '存档校验未通过，文件可能损坏或已被修改')
    } else {
      warnings.push('这是没有文件校验值的旧存档，请核对进度后再导入。')
    }
    validate(st, warnings)
    const featured = st.featured ?? 1
    const summary = {
      version: st.v,
      featured,
      name: names[featured],
      cleared: st.campaign?.cleared || 0,
      battle: st.campaign?.battle?.stageId || 0,
      owned: st.pool.owned.length,
      tickets: st.pool.tickets,
      draws: st.pool.draws,
      endings: count(st.endings),
      letters: count(st.letters),
      night: Object.values(st.afterhours || {}).reduce((n, s) => n + count(s.album), 0),
    }
    if (st.crusade) {
      const c = st.crusade
      summary.raid = {cleared:c.cleared.length,draws:c.draws,art:c.outfits.length,videos:c.videos.length,
        owned:!c.starterId && !c.reviewUnlocked && !c.cleared.length && !c.draws && !c.crusadeRoster.length ? 0 :
          c.starterId && !c.reviewUnlocked ? new Set([c.starterId,...c.crusadeRoster]).size :
          new Set([...st.pool.owned,...c.owned,...c.crusadeRoster]).size}
    }
    return { state: st, summary, warnings }
  }
  function pack(st) {
    requireData(record(st) && st.v === 2, '请选择要导出的游戏进度')
    let text
    try {
      text = JSON.stringify(st, (_, value) => {
        // 防止异常数字被悄悄改成 null。允许游戏脚本和测试环境各自的普通对象。
        if (typeof value === 'number') requireData(Number.isFinite(value))
        if (record(value)) {
          const proto = Object.getPrototypeOf(value)
          requireData(!proto || !Object.getPrototypeOf(proto))
        }
        return value
      })
    } catch {
      throw new Error('暂时无法导出这份存档')
    }
    const { state } = read(text)
    return size(JSON.stringify({ format, version: 1, state, check: checkValue(state) }))
  }
  window.Archive = { maxBytes, pack, read }
})()
