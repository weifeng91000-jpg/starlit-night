// 星夜远征 · 双人契印战。所有随机、抽牌和回合状态随战斗保存。无计时器和 DOM 依赖。
import { energy, energyValue, validEnergy } from './energy'
import { createEncore } from './encore'
import { keepsake } from './keepsake'
import { createMarks } from './marks'
import { duetIds,duetCrew,teamDuet,duetEffect,bonusName,echoOpen,duetOpen,validDuet,heard,equipDuet,arrangeDuet,rememberDuet } from './duet'
import { cards, heroes, slot, special, decks, deckBy, keepsakes, relicOf } from './catalog'
import { mixUnlock, makeMix, mixInfo, validMix, sameMix, weaveCards } from './weave'
import { strategy } from './strategy'
import { remember, validTrace, playback } from './trace'
import { closing, lastPair, replyTable } from './closing'
import { HEALTH as HP, TURNS, HAND, roundConsistent, leading, verdict } from './round'
import { chapters, encounters, legends, enemyRecipe, isMaster } from './routes'
import { illuminate, validLights, lamp } from './light'
import { createRelay } from './relay'
import { createWatchbook } from './watchbook'
import { createRival, rivalId } from './rival'
import { draftIndex } from './draft-pick'
import { createLeague } from './league'
import { createHarbor } from './harbor'
import { createFormation } from './formation'
import { createSparring } from './sparring'
import { createBackplay } from './backplay'
import { createHomeward, readHome, skillKey } from './homeward'
;(() => {
  'use strict'
  const strong = { 水: ['火', '光'], 火: ['光', '风'], 光: ['风', '月'], 风: ['月', '水'], 月: ['水', '火'] }
  const chains = {
    水: '回潮 · 治疗+3',
    火: '燎原 · 攻+3',
    光: '辉铠 · 盾+3',
    风: '掠阵 · 攻+2，蓄势+1',
    月: '映月 · 攻+2并穿盾',
  }
  const link = (prev, next) => (prev && next !== prev && chains[next]) || ''
  const rules = [
    '双方同时出牌，先赢两局取胜。每局四拍，任一方生命归零就提前结算。',
    '局末比较剩余生命，再比护盾。两者都相同则你赢。新一局重置生命、护盾、蓄势与上张元素。',
    '敌方先亮牌。水克火、光，火克光、风，光克风、月，风克月、水，月克水、火。克制的一方攻击 +3。',
    '前后两张牌元素不同即连携。接火加 3 攻，接光加 3 盾，接水治疗 3，接风加 2 攻和 1 蓄势，接月加 2 攻并穿盾。',
    '先治疗和加盾，再同时攻击。护盾留到局末。穿盾直接扣生命，反伤只回敬本拍挡住的伤害。',
    '蓄势提升下一拍攻击，仅生效一次。追击针对已受伤的目标，爆发需要上拍留下蓄势。',
    '起手六张，拍间不补牌。每局可换一次牌，所选牌放到牌堆底，再抽一张，敌方意图不变。',
    '让局立即送对方一胜。双方保留余牌，下局各补三张，最多持有六张。对方已赢一局时，让局即落败。',
    '两名伙伴合计每升两级，每局入场多 1 盾，最多 2 盾。',
  ]
  const variant = (id, key) => skillKey(key) && special[id]?.[key]
  function heroCards(id, snapshot) {
    const plain = heroes[id]?.cards || []
    const substitute = variant(id, snapshot?.tactics?.[id])
    if (!substitute) return plain
    const result = plain.slice()
    result[slot] = substitute
    return result
  }
  function tactics(st, id) {
    if (!Number.isInteger(id) || !special[id]) return null
    const p = st.campaign || {},
      base = heroes[id].cards[slot]
    const echo = echoOpen(st,id)
    const vow = p.cleared >= 15 || st.bonds?.[id] >= 12
    const options = [
      { id: 'base', name: '原技', card: base, unlocked: true, requirement: '默认可用' },
      {
        id: 'echo',
        name: '回忆',
        card: special[id].echo,
        unlocked: echo,
        requirement: '收录她的任一私笺、夜游或主线结局，或通关 1-5',
      },
      { id: 'vow', name: '誓约', card: special[id].vow, unlocked: vow, requirement: '她的好感达到 12，或通关 3-5' },
    ]
    for (const k of ['arc','bay']) if (readHome(st,id,k)) options.push({
      id:k,name:k==='arc'?'追潮':'归灯',card:special[id][k],unlocked:true,requirement:'归航邀约',
    })
    for (const option of options) option.earned = Array.isArray(p.earned) && p.earned.includes(option.card.id)
    const selected = options.find((o) => o.unlocked && o.id === p.tactics?.[id])?.id || 'base'
    return { slot, base, selected, options }
  }
  function equip(st, id, key) {
    const p = st.campaign
    if (
      !p ||
      p.battle ||
      !Array.isArray(st.pool?.owned) ||
      !st.pool.owned.includes(id) ||
      !tactics(st, id)?.options.some((o) => o.id === key && o.unlocked)
    )
      return false
    if (key === 'base') {
      delete p.tactics?.[id]
      if (p.tactics && !Object.keys(p.tactics).length) delete p.tactics
    } else (p.tactics ??= {})[id] = key
    return true
  }
  function collected(st, item, ending) {
    const entry = st?.endings?.[ending]
    return entry?.id === item.hero && entry.venue === item.id && (entry.last === undefined || entry.last === ending)
  }
  function knownEnding(st, item) {
    return item.ends.find((n) => collected(st, item, n))
  }
  function deckCards(deck, snapshot) {
    if(snapshot?.version===5 && snapshot.tier==='draft' || snapshot?.stage?.tier==='draft'){
      const chosen=snapshot.selection?.player
      return Array.isArray(chosen)&&chosen.length===4?chosen.map(id=>cards[id]).filter(Boolean):[]
    }
    const plain = weaveCards(deckBy[deck?.id ?? deck], snapshot, cards)
    const replacement = relicOf(snapshot?.relic)?.card || reserveCard(snapshot?.reserve) ||
      (snapshot?.duet && teamDuet(snapshot.team)===snapshot.duet && cards['pair'+snapshot.duet])
    if (!replacement || !plain.length || (replacement.hero && snapshot.team?.includes(replacement.hero))) return plain
    const list = plain.slice()
    list[slot] = replacement
    return list
  }
  function relics(st, deck = st?.campaign?.deck || 'dawn') {
    const base = deckCards(deck)[slot] || deckBy.dawn.cards[slot]
    const options = [
      {
        id: 0,
        name: '原组牌',
        hero: 0,
        place: '',
        skill: '',
        story: '',
        requirement: '',
        unlocked: true,
        current: false,
        card: base,
      },
    ]
    for (const item of keepsakes) {
      const { ends, stories, ...entry } = item
      const active = st?.moves?.[item.hero]
      const known = knownEnding(st, item)
      const current = ends.includes(active) && collected(st, item, active)
      const story = stories[current ? active : known] || ''
      options.push({ ...entry, story, unlocked: !!known, current })
    }
    const selected = options.find((o) => o.unlocked && o.id === st?.campaign?.relic)?.id || 0
    return { slot, base, selected, options }
  }
  function equipRelic(st, id) {
    const p = st?.campaign
    const item = relicOf(id)
    if (!p || typeof p !== 'object' || Array.isArray(p) || p.battle || (id !== 0 && (!item || !knownEnding(st, item))))
      return false
    delete p.reserve
    delete p.duet
    if (id) p.relic = id
    else delete p.relic
    return true
  }

  // 援护与信物共用第四张公共牌。沿用伙伴的原技能和编号，不能同时上阵。
  const support = { 4: cards.h44, 5: cards.h54, 6: cards.h62, 7: cards.h74, 8: cards.h84 }
  const reserveCard = (id) => (Number.isInteger(id) && support[id]) || null
  function reserveStatus(st, id, team) {
    const owned = Array.isArray(st?.pool?.owned) && st.pool.owned.includes(id)
    const trained = st?.trained?.[id] === 1 || st?.trained?.[id] === true
    const value = (n) => (Number.isSafeInteger(n) && n >= 0 ? n : 0)
    const level = 1 + Math.floor((value(st?.xp?.[id]) + value(st?.pool?.copies?.[id]) * 30) / 100)
    const unlocked = owned && integer(st?.campaign?.cleared, 5, stages.length) && (trained || level >= 2)
    const active = Array.isArray(team) && team.includes(id)
    const available = unlocked && !active && validTeam(team, st.pool.owned)
    return { owned, trained, level, unlocked, active, available }
  }
  function canReserve(st, id, team = st?.campaign?.team) {
    return !!reserveCard(id) && reserveStatus(st, id, team).available
  }
  function reserves(st, deck = st?.campaign?.deck || 'dawn') {
    const p = st?.campaign
    const base = deckCards(deck)[slot] || deckBy.dawn.cards[slot]
    const options = [
      {
        id: 0,
        name: '原组牌',
        hero: 0,
        card: base,
        requirement: '',
        owned: true,
        trained: false,
        level: 1,
        unlocked: true,
        active: false,
        available: true,
      },
    ]
    for (const card of Object.values(support)) {
      const id = card.hero
      const state = reserveStatus(st, id, p?.team)
      const requirement = '已结契并通关 1-5，武器试炼首胜或达到 2 级'
      options.push({ id, name: heroes[id].name, hero: id, card, requirement, ...state })
    }
    const selected = options.find((o) => o.available && o.id === p?.reserve)?.id || 0
    return { slot, base, selected, options }
  }
  function equipReserve(st, id) {
    const p = st?.campaign
    if (!p || typeof p !== 'object' || Array.isArray(p) || p.battle || (id !== 0 && !canReserve(st, id))) return false
    delete p.relic
    delete p.duet
    if (id) p.reserve = id
    else delete p.reserve
    return true
  }
  // 兼容旧版双参 normalize。持有和编队必验，传完整存档时再核对试炼或等级。
  function validReserve(id, team, cleared, owned, st) {
    return (
      !!reserveCard(id) &&
      integer(cleared, 5, stages.length) &&
      owned.includes(id) &&
      !team.includes(id) &&
      (st === undefined || canReserve(st, id, team))
    )
  }

  const sightings = [
    '灯匠指着焦黑的灯芯。那只飞蛾亲了它一下，整条街的光就跟着飞走了。',
    '金色触须探进灯罩，卷起两团火，像在给什么东西引路。',
    '盐粒落在甲板上，像下小雨。蛾群从海上飞来，翅膀夹缝里露出一角旧信纸。',
    '灯塔的门闩已经烧穿。一只赤尾蛾倒挂在门后，每有脚步经过就敲一下铜铃。',
    '成千上万盏灯火在蛾后翅下摇曳。你看到她怀里藏着一枚缺了角的红色封蜡。',
    '潮水没过鞋面，一颗珍珠滚到脚边。靠近耳边，能听见两个人在互相道晚安。',
    '贝壳每次合拢，水面就落下一层霜。霜上冻住了半截写给星港的地址。',
    '螺口卡着一段红绳。你伸手去取，两排细牙猛地咬住了手套。',
    '那首歌唱得分毫不差，唯独到了换气的地方，雾里的歌者从没有停过。',
    '海湾深处，蚌母在一遍遍练习最后一句。她也在等那个应该回信的人。',
    '幼隼把信封衔到崖边。看你靠近，它便又往悬崖外挪了一小步。',
    '一排爪痕截断了石阶。风从山顶吹来，所有的鸟影却都静止不动。',
    '长隼足上系着串送信铃。铃舌上密密刻着日期，最后一笔停在百年前。',
    '一只金雕盘踞在废驿站的房梁上。它的巢，竟是用几百封退信搭成的。',
    '隼王翅下压着一张星港旧地图。钟楼的位置被啄穿了，纸背透出一丝月光。',
    '每过一秒，铜镜里的倒影就老一岁。你移开眼，听见有人从钟顶倒数。',
    '摆偶的右手拿着邮戳。它一遍又一遍，把同一个日期盖在空气里。',
    '钟匠把自己的脸换成了表盘。两根指针同时指向你手里的封蜡。',
    '镜面里有人向你伸手邀舞。那只手握着一把细刃，步子却和你一模一样。',
    '镜灵举起一封完好的契约信。你一伸手，镜里的队友竟也转过身来拦你。',
    '穿过镜子时，第一片碎瓷擦过你的衣袖。卫士说，白昼圣庭从来没有夜班。',
    '执旗官把红旗插进石缝。翻卷的旗面上，一枚火印和你手里的封蜡严丝合缝。',
    '城门在日影里一点点合拢。守门人把剑横过来，要你报出收信人的名字。',
    '断剑离开了石台。剑身映着满城灯火，这座永昼的庭院竟也曾有过夜晚。',
    '圣骑摘下头盔，露出一片星海。胸甲里有一张纸条，写着最后一位送信人的去向。',
    '幼龙一口一颗，把星星从天上摘下来。它说古龙怕黑，等信的人也怕黑。',
    '赤龙在给一捆受潮的信烘火。火势太大，连信封上的名字都快看不清了。',
    '白龙的每一片鳞上都刻着一个名字。只有靠近心口的那一片，始终是空白。',
    '两条龙异口同声地问，要是收信人早就不在了，这封信还应该送到哪里。',
    '古龙把最后一块封蜡按在爪下。信封背面写着，致百年后，依然为我点灯的人。',
  ]
  const endings = [
    '蛾后松开翅膀，七座灯塔依次点亮。半枚封蜡留在你掌心，带着海盐的味道。',
    '璃歌替蚌母唱完最后一句。潮水退去，空贝壳里只留着一根指向山顶的金羽。',
    '山风卷起地图。远处的钟楼倒走了整整一圈，金羽从指间飞向钟轮。',
    '最后一面镜子碎了。光从裂缝里落下来，一条白石长路直通圣庭。',
    '空盔甲低头行礼。它守了一百年的路，今晚终于有人走到了尽头。',
    '你在收信人一栏写下「星港的每一盏灯」。古龙合上眼，伙伴们陪你拆开了信。里面只写了两个字——到家。',
  ]
  const stages = encounters.map(([name, style, , , tip, rule = ''], i) => {
    const id = i + 1,
      ch = chapters[Math.floor(i / 5)],
      boss = id % 5 === 0
    const list = enemyRecipe(id).map(key=>cards[key])
    return {
      id,
      chapter: ch.id,
      name,
      art: ch.art,
      boss,
      element: ch.element,
      elements: [...new Set(list.map((c) => c.element))],
      style,
      tip,
      tickets: boss ? 3 : 1,
      rule,
      story: sightings[i],
      ending: boss ? endings[ch.id - 1] : '',
      cards: list,
    }
  })

  // 传奇沿用已有敌技。公开整副牌和双方都能利用的场地，洗牌、抽牌仍按普通规则。
  const masters = legends.map(({id,title,field,tip})=>{
    const s = stages[id - 1]
    const list = enemyRecipe(id,true).map(key=>cards[key])
    return { ...s, master:true, title, field, tip, rule:s.rule+'。'+field,
      cards:list, elements:[...new Set(list.map(c=>c.element))] }
  })
  const masterStage = (id) => masters.find((s) => s.id === id) || null
  // 逐更加入本章进阶敌技，哨兵和精英保留两张主招。首领只保留普通被动。
  const patrol = stages.map(s => {
    const veteran = masterStage(s.chapter * 5).cards
    const keep = s.boss ? 0 : s.id % 5 === 4 ? 2 : 7
    const list = keep ? veteran.slice(0, 14 - keep).concat(s.cards.slice(-keep)) : veteran
    return {...s,cards:list,elements:[...new Set(list.map(c=>c.element))],
      tip:'每更只打一局，最多四拍。灯规对双方生效，可换牌一次。'}
  })
  const stageFor = (b) => b.version === 5 ? rival.stage(b.stageId, b.tier, b.selection)
    : b.light ? {...patrol[b.stageId - 1],light:b.light.slice()}
    : b.version === 3 ? masterStage(b.stageId) : stages[b.stageId - 1]

  // 预览、实战、敌人的推演共用此结算器。两边都只看拍初状态，不能靠先后顺序抢杀。
  function prepare(me, them, move, other, turn, boss, detail, spend, field) {
    const tags = detail ? [] : null
    let attack = move.attack + me.charge,
      shield = me.shield + move.shield,
      heal = move.heal
    let charge = move.charge || 0,
      reflect = move.reflect || 0,
      pierce = !!move.pierce
    const chain = me.last && me.last !== move.element
    if (me.charge) tags?.push('蓄势 +' + me.charge)
    if (strong[move.element].includes(other.element)) {
      attack += 3
      tags?.push('克制 +3')
    }
    if (chain) {
      tags?.push(link(me.last, move.element))
      switch (move.element) {
        case '水':
          heal += 3
          break
        case '火':
          attack += 3
          break
        case '光':
          shield += 3
          break
        case '风':
          attack += 2
          charge++
          break
        case '月':
          attack += 2
          pierce = true
          break
      }
    }
    const harmony=move.pair && duetEffect(move.pair,me.last)
    if(harmony){
      attack+=harmony.attack||0
      shield+=harmony.shield||0
      heal+=harmony.heal||0
      charge+=harmony.charge||0
      reflect+=harmony.reflect||0
      pierce||=!!harmony.pierce
      if(detail)tags.unshift('合奏 · 前'+me.last+' '+bonusName(harmony))
    }
    if (move.hunt && them.hp < them.maxHp) {
      attack += move.hunt
      tags?.push('追击 +' + move.hunt)
    }
    if (move.burst && me.charge) {
      attack += move.burst
      tags?.push('爆发 +' + move.burst)
    }
    if (move.finish && turn === TURNS) {
      attack += move.finish
      tags?.push('终击 +' + move.finish)
    }
    if (move.riposte && other.shield) {
      attack += move.riposte
      tags?.push('破阵 +' + move.riposte)
    }
    if (boss === 5 && turn === 3) {
      attack += 3
      tags?.push('焚灯 +3')
    } else if (boss === 10 && turn >= 3) {
      heal += 2
      tags?.push('溺歌 恢复2')
    } else if (boss === 15 && them.hp <= 13) {
      attack += 3
      tags?.push('猎杀 +3')
    } else if (boss === 20) {
      reflect += 2
    } else if (boss === 25 && turn % 2) {
      shield += 2
      tags?.push('圣铠 盾+2')
    } else if (boss === 30 && chain) {
      attack += 2
      tags?.push('噬星 +2')
    }
    if (move.pierce && !(chain && move.element === '月')) tags?.push('穿盾')
    const reduced = spend && strong[other.element].includes(move.element)
    if (spend) {
      const boost = energy.effect(move.element, reduced)
      if (detail) tags.push((reduced ? '强化受克 · ' : '星能 · ') + boost.label)
      attack += boost.attack || 0
      charge += boost.charge || 0
      shield += boost.shield || 0
      reflect += boost.reflect || 0
      pierce ||= !!boost.pierce
      if (boost.heal) {
        // 普通水牌仅换算强化额外产生的溢出。票根在下一段统一结算。
        if (move.venue !== 32 && field !== 10) {
          const extra = Math.max(0, boost.heal - Math.max(0, me.maxHp - me.hp - heal))
          shield += extra
          if (extra) tags?.push('转盾 +' + extra)
        }
        heal += boost.heal
      }
    }
    if (move.venue === 32 || field === 10) {
      const extra = Math.max(0, me.hp + heal - me.maxHp)
      shield += extra
      if (extra) tags?.push((field === 10 ? '满潮 盾+' : '和声 盾+') + extra)
    }
    heal = Math.min(me.maxHp - me.hp, heal)
    const outcome = {
      attack,
      damage: 0,
      shield,
      heal,
      hp: me.hp + heal,
      charge,
      pierce,
      reflect,
      blocked: 0,
      reflected: 0,
      tags,
    }
    if (me.energy !== undefined) {
      outcome.energy = energy.after(me.energy, spend, !!chain)
      if (detail) {
        outcome.spent = spend
        outcome.power = spend ? (reduced ? 1 : 2) : 0
      }
    }
    return outcome
  }
  function fieldEffect(id, s, other, move, reply, a) {
    if (id === 5 && s.charge && !a.pierce) {
      a.pierce = true
      a.tags?.push('引火 穿盾')
    } else if (id === 15 && a.charge && s.last && s.last !== move.element) {
      a.shield += a.charge
      a.tags?.push('借风 盾+' + a.charge)
    } else if (id === 25 && reply.shield && a.pierce && reply.venue !== 38) {
      // 红线铃铛本就会阻止穿盾，交给后续信物逻辑处理，保留它的反击。
      a.pierce = false
      a.tags?.push('守誓 阻止穿盾')
    } else if (id === 30 && other.last === move.element) {
      a.energy = energy.max
      a.tags?.push('回环 星能回满')
    }
  }
  function visibleSide({hp,maxHp,shield,charge,last,energy:power}, card, spend) {
    const harmony=card.pair && duetEffect(card.pair,last)
    return {hp,maxHp,shield,charge,last,energy:power,card,spend,
      ...(spend?{boost:[energy.effect(card.element,false),energy.effect(card.element,true)]}:{}),
      ...(harmony?{harmony,caption:'合奏 · 前'+last+' '+bonusName(harmony)}:{})}
  }
  function resolve(player, enemy, pc, ec, turn, stageId, detail, boost = false, master = false, light) {
    if(detail && globalThis.StarportRules){
      const result=globalThis.StarportRules('combat.resolve',{
        stage:stageId,turn,master,margin:!!(master||light||rivalId(stageId)),lights:light?.map(lamp),
        player:visibleSide(player,pc,boost && player.energy===energy.max),
        enemy:visibleSide(enemy,ec,enemy.energy===energy.max)
      })
      if(result)return result
    }
    const field = master ? stageId : 0
    const p = prepare(player, enemy, pc, ec, turn, 0, detail, boost && player.energy === energy.max, field)
    const e = prepare(enemy, player, ec, pc, turn, stageId, detail, enemy.energy === energy.max, field)
    if (master) {
      fieldEffect(field, player, enemy, pc, ec, p)
      fieldEffect(field, enemy, player, ec, pc, e)
      if (field === 20 && pc.element === ec.element) {
        ;[p.shield, e.shield] = [e.shield, p.shield]
        p.tags?.push('易位 得盾' + p.shield)
        e.tags?.push('易位 得盾' + e.shield)
      }
    }
    if (light) {
      illuminate(light, player, enemy, pc, ec, p, boost && player.energy === energy.max)
      illuminate(light, enemy, player, ec, pc, e, enemy.energy === energy.max)
    }
    // 以元素、蓄势和首领效果全部生效后的攻防值判定，每张信物只有这一次机会。
    if (pc.venue === 8 && e.attack >= 10) {
      e.attack -= 5
      p.tags?.push('同舟 敌攻−5')
    } else if (pc.venue === 13 && turn === 3) {
      const cut = Math.min(5, e.attack)
      e.attack -= cut
      p.tags?.push('错拍 敌攻−' + cut)
      if (e.charge) p.tags?.push('打断蓄势')
      e.charge = 0
    } else if (pc.venue === 38 && e.pierce) {
      e.pierce = false
      p.attack += 5
      p.tags?.push('识破 攻+5')
      e.tags?.push('穿盾失效')
    }
    // Use Godot for visible turn resolution. Simulated rival replies stay
    // inside the rule module, as do headless and pre-initialization games.
    if (detail && typeof window !== 'undefined' && window.StarBattle?.settle) {
      const resolved = window.StarBattle.settle({
        player:p, enemy:e, finalBeat:turn===TURNS, margin:!!(master||light||rivalId(stageId)),
        twin:pc.venue===18 && strong[pc.element].includes(ec.element)
      })
      if (resolved) return resolved
    }
    p.blocked = e.pierce ? 0 : Math.min(p.shield, e.attack)
    e.blocked = p.pierce ? 0 : Math.min(e.shield, p.attack)
    p.shield -= p.blocked
    e.shield -= e.blocked
    p.reflected = Math.min(p.blocked, p.reflect)
    e.reflected = Math.min(e.blocked, e.reflect)
    if (p.reflected) p.tags?.push('反伤 ' + p.reflected)
    if (e.reflected) e.tags?.push('反伤 ' + e.reflected)
    p.damage = p.attack - e.blocked + p.reflected
    e.damage = e.attack - p.blocked + e.reflected
    if (pc.venue === 18 && strong[pc.element].includes(ec.element)) {
      p.damage += 5
      p.tags?.push('双星 直伤+5')
    }
    // 溢伤属于出手者。按对面本拍治疗后的生命计算，含反伤与信物直伤。
    const margin = master || light || rivalId(stageId)
    if (margin) {
      p.overkill = Math.max(0, p.damage - e.hp)
      e.overkill = Math.max(0, e.damage - p.hp)
    }
    p.hp = Math.max(0, p.hp - e.damage)
    e.hp = Math.max(0, e.hp - p.damage)
    const over = !p.hp || !e.hp || turn === TURNS
    const winner = over ? leading(p, e, margin ? { player: p.overkill, enemy: e.overkill } : null) : null
    return { player: p, enemy: e, winner }
  }
  function initial() {
    return { cleared: 0, team: [1, 2], deck: 'dawn', battle: null, sequence: 0 }
  }
  const validTeam = (team, owned) =>
    Array.isArray(team) &&
    Array.isArray(owned) &&
    team.length === 2 &&
    team[0] !== team[1] &&
    Array.from(team).every((id) => Number.isInteger(id) && heroes[id] && owned.includes(id))
  function recruit(st,seat,id){
    const p=st?.campaign,owned=st?.pool?.owned
    if(!p||p.battle||(seat!==0 && seat!==1)||!validTeam(p.team,owned)||p.team.includes(id))return false
    const team=p.team.slice()
    team[seat]=id
    if(!validTeam(team,owned))return false
    p.team=team
    if(p.reserve===id)delete p.reserve
    delete p.duet
    return true
  }
  const validDeck = (d, cleared) => typeof d === 'string' && deckBy[d]?.unlock <= cleared
  function bonus(team, levels) {
    const lv = (id) => Math.max(1, (typeof levels === 'function' ? levels(id) : levels?.[id]) || 1)
    return Math.min(2, Math.floor((lv(team[0]) + lv(team[1]) - 2) / 2))
  }
  function random(b) {
    b.seed = (Math.imul(b.seed, 1664525) + 1013904223) >>> 0
    return b.seed / 4294967296
  }
  function side(b, list) {
    const pile = list.map((c) => c.id)
    for (let i = pile.length - 1; i > 0; --i) {
      const j = Math.floor(random(b) * (i + 1))
      ;[pile[i], pile[j]] = [pile[j], pile[i]]
    }
    return { wins: 0, hp: HP, maxHp: HP, charge: 0, shield: 0, last: '', hand: [], pile, used: [] }
  }
  function roster(b) {
    return heroCards(b.team[0], b).concat(heroCards(b.team[1], b), deckCards(b.deck, b))
  }
  function publicSide(s) {
    const { hp, maxHp, shield, charge, last, wins } = s
    return { hp, maxHp, shield, charge, last, wins, handSize: s.hand.length, remaining: s.pile.length,
      ...(s.energy !== undefined ? { energy:s.energy } : {}) }
  }
  function event(b, events, entry) {
    events.push(entry)
    b.log.unshift(entry.text)
  }
  function closeRound(b, winner, reason, events) {
    const verdict=globalThis.StarportRules?.('combat.round',{wins:b[winner].wins,single:!!b.light})
    b[winner].wins=verdict?.wins ?? b[winner].wins+1
    b.roundWinner = winner
    b.reason = reason
    b.phase = 'round'
    b.intent = null
    const text = (winner === 'player' ? '我方' : '敌方') + '拿下第 ' + b.round + ' 局 · ' + reason
    event(b, events, { type: 'round', winner, text })
    if (verdict?.done ?? (b.light || b[winner].wins === 2)) {
      b.phase = 'done'
      b.winner = winner
      const text = (winner === 'player' ? '战斗胜利' : '战斗落败') + ' · ' + b.player.wins + ' 比 ' + b.enemy.wins
      event(b, events, { type: 'done', winner, text })
    }
  }
  // Both the real draw and its preview use counts, never the order of the pile.
  function drawCount(handSize, remaining, open = false) {
    return globalThis.StarportRules?.('combat.draw',{hand:handSize,remaining,open})
      ?? Math.min(remaining, HAND - handSize, open ? HAND : 3)
  }
  function nextRound(b, events) {
    b.round++
    b.turn = 1
    b.phase = 'play'
    b.roundWinner = null
    b.reason = ''
    if (b.overkill) delete b.overkill
    b.swapped = false
    b.enemySwapped = false
    for (const s of [b.player, b.enemy]) {
      s.hp = s.maxHp
      s.shield = s === b.player ? b.bonus : 0
      s.last = ''
      s.charge = 0
      s.hand.push(...s.pile.splice(0, drawCount(s.hand.length, s.pile.length, b.round === 1)))
    }
    if (b.round > 1) event(b, events, { type: 'next', side: 'player', text: '第 ' + b.round + ' 局 · 留牌再战' })
    plan(b, events)
  }
  // The whole loadout is committed in one operation. A preview never mutates
  // a save, even if the player switches recipes, opens a puzzle or cancels.
  function equipDeck(p, id, mix) {
    if (!p || p.battle || !validDeck(id, p.cleared) ||
        (mix !== undefined && !validMix(id, mix, p.cleared))) return false
    p.deck = id
    if (mix) p.mix = mix.slice()
    else delete p.mix
    return true
  }
  // Campaign entry point. A saved match always finishes under its initial rules.
  function challenge(st, stageId, levels, seed, master = false) {
    const p = st.campaign
    return start(p, stageId, p.team, p.deck, st.pool.owned, seed, levels, st, stageId >= energy.unlock, master)
  }
  // The compact signature also creates v1 boards for the fixed tactical puzzles.
  function start(p, stageId, team = p.team, d = p.deck, owned = [1, 2], seed, levels, st, charged = false, master = false) {
    return deal(p, stageId, team, d, owned, seed, levels, st, charged, master)
  }
  function supply(st, stageId, shield, seed, light, ticketVersion) {
    const p = {...st.campaign, battle: null}
    if (!validLights(light) || !integer(shield, 0, 2) || stageId > p.cleared) return null
    return deal(p, stageId, p.team, p.deck, st.pool.owned, seed, undefined, st, true, false, {light,shield,ticketVersion})
  }
  function deal(p, stageId, team, d, owned, seed, levels, st, charged, master, mode) {
    const light = mode?.light, duel = mode?.rival
    const item = relicOf(p.relic)
    if (
      p.battle ||
      !Number.isInteger(stageId) ||
      (!duel && (!stages[stageId - 1] || stageId > p.cleared + 1)) ||
      typeof master !== 'boolean' ||
      (master && (!masterStage(stageId) || !integer(p.cleared, stageId, stages.length))) ||
      !validTeam(team, owned) ||
      !validDeck(d, p.cleared) ||
      (d === p.deck && p.mix !== undefined && !validMix(d, p.mix, p.cleared)) ||
      (p.relic !== undefined && (!item || !knownEnding(st, item))) ||
      (p.duet !== undefined && (duel || item || p.reserve!==undefined || !st || !validDuet(st,p.duet,team))) ||
      (p.reserve !== undefined && (item || !st || !validReserve(p.reserve, team, p.cleared, owned, st)))
    )
      return null
    const b = {
      version: duel ? 5 : light ? 4 : master ? 3 : charged && stageId >= energy.unlock ? 2 : 1,
      ...(duel ? {tier:duel.tier} : {}),
      ...(duel && mode.selection ? {selection:mode.selection} : {}),
      ...(light ? {light:light.slice()} : {}),
      ...(mode?.ticketVersion === 2 ? {ticketVersion:2} : {}),
      ...(master ? { master: true } : {}),
      stageId,
      team: team.slice(),
      deck: d,
      seed: (seed ?? Math.random() * 4294967296) >>> 0,
      sequence: p.sequence ?? 0,
      startCleared: p.cleared,
      round: 0,
      winner: null,
      bonus: mode?.shield ?? bonus(team, levels),
      log: [],
    }
    if (p.tactics) {
      for (const id of team) {
        const key = p.tactics[id]
        if (variant(id, key) && (!st || tactics(st, id).selected === key)) (b.tactics ??= {})[id] = key
      }
    }
    if (p.mix && p.deck === d) b.mix = p.mix.slice()
    if (item) b.relic = item.id
    if (p.duet) b.duet = p.duet
    if (p.reserve !== undefined) b.reserve = p.reserve
    b.player = side(b, roster(b))
    b.enemy = side(b, stageFor(b).cards)
    if (b.version >= 2) b.player.energy = b.enemy.energy = 0
    p.team = team.slice()
    if (p.deck !== d) delete p.mix
    p.deck = d
    p.battle = b
    nextRound(b, [])
    return b
  }
  const asCard = (id) => cards[id]
  function view(b) {
    const { stageId, deck, turn, round, phase, reason, winner, roundWinner, bonus } = b
    return {
      stageId,
      stage: stageFor(b),
      ...(b.version===5 && b.selection ? {selection:b.selection} : {}),
      ...(b.light ? {light:b.light.slice()} : {}),
      ...(b.master ? { master: true } : {}),
      ...(b.overkill ? { overkill: { ...b.overkill } } : {}),
      team: b.team.slice(),
      deck,
      ...(b.mix ? { mix: b.mix.slice(), startCleared: b.startCleared } : {}),
      ...(b.relic ? { relic: b.relic } : {}),
      ...(b.duet ? {duet:b.duet} : {}),
      ...(b.reserve ? { reserve: b.reserve } : {}),
      turn,
      round,
      phase,
      winner,
      roundWinner,
      reason,
      bonus,
      maxTurns: TURNS,
      player: publicSide(b.player),
      enemy: publicSide(b.enemy),
      hand: b.player.hand.map(asCard),
      intent: cards[b.intent] || null,
      canSwap: phase === 'play' && !b.swapped && b.player.pile.length > 0,
      canPass: phase === 'play' && !b.light,
      log: b.log.slice(),
    }
  }
  function preview(b, index, boost = false) {
    if (b.phase !== 'play' || !Number.isInteger(index) || !b.player.hand[index]) return null
    if (typeof boost !== 'boolean' || (boost && b.player.energy !== energy.max)) return null
    return resolve(b.player, b.enemy, cards[b.player.hand[index]], cards[b.intent], b.turn, b.stageId, true, boost, b.master, b.light)
  }
  function swap(s, index) {
    s.pile.push(s.hand[index])
    s.hand[index] = s.pile.shift()
  }
  function apply(s, move, outcome) {
    s.hand.splice(s.hand.indexOf(move.id), 1)
    s.used.push(move.id)
    s.last = move.element
    s.hp = outcome.hp
    if (s.energy !== undefined) s.energy = outcome.energy
    s.charge = outcome.charge
    s.shield = outcome.shield
  }
  function act(b, action) {
    const events = []
    const { type, index } = action || {}
    if (action?.boost !== undefined && (type !== 'play' || typeof action.boost !== 'boolean' ||
        (action.boost && b.player.energy !== energy.max))) return events
    if (b.phase === 'round' && type === 'next') {
      nextRound(b, events)
      return events
    }
    if (b.phase !== 'play') return events
    if (type === 'pass') {
      if (b.light) return events
      event(b, events, { type, side: 'player', text: '我方保留手牌，让出本局' })
      closeRound(b, 'enemy', '我方让局', events)
    } else if (Number.isInteger(index) && b.player.hand[index]) {
      if (type === 'swap' && !b.swapped && b.player.pile.length) {
        b.swapped = true
        const from = cards[b.player.hand[index]]
        swap(b.player, index)
        const to = cards[b.player.hand[index]]
        event(b, events, { type, side: 'player', from, to, text: '换下' + from.name + '，抽到' + to.name })
      } else if (type === 'play') {
        const result = preview(b, index, action.boost)
        const player = cards[b.player.hand[index]],
          enemy = cards[b.intent]
        remember(b, !!action.boost)
        apply(b.player, player, result.player)
        apply(b.enemy, enemy, result.enemy)
        const text =
          b.round +
          ' 局 ' +
          b.turn +
          ' 拍　' +
          (result.player.spent ? '✦' : '') + player.name +
          ' 伤' +
          result.player.damage +
          ' · ' +
          (result.enemy.spent ? '✦' : '') + enemy.name +
          ' 伤' +
          result.enemy.damage
        event(b, events, { type: 'clash', player, enemy, preview: result, text })
        if (result.winner) {
          if (result.player.overkill !== undefined && !b.player.hp && !b.enemy.hp)
            b.overkill = { player: result.player.overkill, enemy: result.enemy.overkill }
          closeRound(b, result.winner, verdict(b.player, b.enemy, b.overkill), events)
        } else {
          b.turn++
          plan(b, events)
        }
      }
    }
    return events
  }
  // 局内阵容和等级盾是开战快照。结算或撤退后旧副本失效，首领复战必须再开一场。
  const current = (p, b) =>
    !b.closed && (b.sequence ?? 0) === (p.sequence ?? 0) && (b.startCleared === undefined || b.startCleared === p.cleared)
  function finish(p) {
    const b = p.battle
    if (b?.phase !== 'done' || b.version >= 4 || !current(p, b)) return null
    const stageId = b.stageId,
      stage = stages[stageId - 1],
      win = b.winner === 'player'
    const clear=globalThis.StarportRules?.('journey.clear',{win,stage:stageId,cleared:p.cleared,boss:!!stage.boss,tickets:stage.tickets})
    const first = clear?.first ?? (win && stageId === p.cleared + 1)
    const tickets = clear?.tickets ?? (first ? stage.tickets : win && stage.boss ? 1 : 0)
    const unlocked = first ? decks.filter((d) => d.unlock === stageId).map((d) => d.id) : []
    if (first) p.cleared = stageId
    const result = { stageId, first, win, tickets, unlocked }
    if (win && !b.master && !p.seals?.includes(stageId)) {
      const proof=marks.read(stageId,review(b))
      if(proof?.done){
        ;(p.seals??=[]).push(stageId)
        result.seal=stageId
      }
    }
    if (b.master) {
      result.master = true
      if (win && !p.trophies?.includes(stageId)) {
        (p.trophies ??= []).push(stageId)
        result.trophy = stageId
      }
    }
    if (win && b.tactics) {
      const fresh = b.player.used.map(asCard).filter((c) => c.kind === '结契' && !p.earned?.includes(c.id))
      if (fresh.length) {
        result.newTactics = fresh
        p.earned = (p.earned || []).concat(fresh.map((c) => c.id))
      }
    }
    quit(p)
    return result
  }
  function quit(p) {
    if (!p.battle) return
    p.battle.closed = true
    p.sequence = (p.sequence ?? 0) + 1
    p.battle = null
  }

  // 决策函数只接收公开局面、公开的未使用牌种，以及决策者自己的手牌。
  // 预测对面可能用的牌，按可见对局结果和角色偏好加权，不接收对面的手牌、抽牌堆或随机种子。
  function potential(move) {
    return (
      move.attack +
      move.shield * 0.78 +
      move.heal * 0.55 +
      (move.charge || 0) * 0.65 +
      (move.reflect || 0) * 0.46 +
      (move.hunt || 0) * 0.6 +
      (move.burst || 0) * 0.4 +
      (move.finish || 0) * 0.35 +
      (move.riposte || 0) * 0.45 +
      (move.venue ? 2 : 0) +
      (move.pierce ? 1 : 0)
    )
  }
  function followUp(move, hand, turn, charge, legacy) {
    if (turn >= TURNS || hand.length < 2) return 0
    let best = 0
    // 同招共用同一张牌的定义。实战只消耗手里第一张，固定残局与旧巡夜保留原判断。
    const played = hand.indexOf(move)
    for (let i = 0; i < hand.length; i++) {
      const next = hand[i]
      if (legacy ? next === move : i === played) continue
      const different = move.element !== next.element
      const value =
        (different ? 1 : 0) + (charge ? (next.burst || 0) * 0.6 : 0) + (turn === TURNS - 1 ? (next.finish || 0) * 0.35 : 0)
      if (best < value) best = value
    }
    return best
  }
  function rate(result, us, them, move, hand, turn, style, isPlayer, single = false, legacy = false) {
    const a = isPlayer ? result.player : result.enemy,
      b = isPlayer ? result.enemy : result.player
    const hp = a.hp - b.hp
    const save = !single && them.wins === 0 ? 0.32 : 0.08
    const retained = energyValue(a.energy, b.energy, isPlayer)
    let score = hp - potential(move) * save + retained
    if (result.winner) {
      const won = result.winner === (isPlayer ? 'player' : 'enemy')
      return (won ? 45 : -45) + hp * 0.07 - potential(move) * 0.35 + (single || (won ? us.wins : them.wins) ? 0 : retained)
    }
    score += (a.shield - b.shield) * 0.53 + (a.charge - b.charge) * 0.78
      + followUp(move, hand, turn, a.charge, legacy || us.energy === undefined)
    if (style === '蓄势') score += a.charge * 0.55 + (us.charge && move.burst ? 1 : 0)
    else if (style === '反击') score += a.reflected * 0.65
    else if (style === '连携' && us.last && us.last !== move.element) score += 1
    else if (style === '守势') score += (a.blocked + a.shield) * 0.24
    else if (style === '续航') score += a.heal * 0.48
    else if (style === '追击') score += them.hp < HP && move.hunt ? 1.8 : a.damage * 0.15
    else if (style === '强攻') score += a.damage * 0.3
    return score
  }
  function chooseAction(advanced, stage, player, enemy, turn, hand, canSwap, rated){
    return globalThis.StarportRules?.('combat.think',{
      advanced,stage:stage.id,master:!!stage.master,single:!!stage.light,turn,wins:player.wins,
      deficit:player.hp-enemy.hp,swap:canSwap,cost:potential(hand[rated.at(-1).index]),
      rated:rated.map(({index,score,best})=>({index,score,best}))
    })
  }
  const {tendencies, masterDecision} = strategy({ cards, strong, energy, resolve, potential, rate, TURNS, chooseAction })
  function decide({ stage, player, enemy, turn, hand, possible, habits, canSwap }) {
    const rated = hand.map((move, index) => {
      let total = 0,
        weights = 0,
        worst = Infinity,
        best = -Infinity
      for (const reply of possible) {
        let result = resolve(player, enemy, reply, move, turn, stage.id, false, player.energy === energy.max, stage.master)
        // 强化穿盾可能让残盾留到双归零判定。首领在认定能拿下本局前，复核玩家留能的回应。
        if (stage.boss && player.energy === energy.max && result.winner === 'enemy') {
          const plain = resolve(player, enemy, reply, move, turn, stage.id, false, false, stage.master)
          if (plain.winner !== 'enemy') result = plain
        }
        const value = rate(result, enemy, player, move, hand, turn, stage.style, false)
        const w =
          1 +
          (strong[reply.element].includes(move.element) ? habits.counter : 0) +
          (reply.shield >= 3 ? habits.guard - 0.5 : 0) +
          (player.last && player.last !== reply.element ? 0.6 : 0) +
          (player.charge && reply.burst ? 0.8 : 0)
        total += value * w
        weights += w
        worst = Math.min(worst, value)
        best = Math.max(best, value)
      }
      const risk = stage.id >= 11 && (player.wins > enemy.wins || enemy.hp > player.hp) ? 0.19 : 0.06
      return { index, score: (total / weights) * (1 - risk) + worst * risk, best }
    })
    rated.sort((a, b) => b.score - a.score)
    const choice=chooseAction(false,stage,player,enemy,turn,hand,canSwap,rated)
    if(choice)return choice
    const top = rated[0],
      low = rated[rated.length - 1]
    if (
      !player.wins &&
      turn >= 3 &&
      stage.id > 2 &&
      enemy.hp < player.hp &&
      (rated.every((c) => c.best < -35) || (player.hp - enemy.hp > 10 && top.score < -9))
    ) {
      return { type: 'pass' }
    }
    if (
      canSwap &&
      hand.length >= 2 &&
      stage.id > 2 &&
      ((turn >= 3 && top.score < -4) || (turn <= 2 && top.score - low.score >= 4 && potential(hand[low.index]) < 9))
    )
      return { type: 'swap', index: low.index }
    return { type: 'play', index: top.index }
  }
  function plan(b, events) {
    const stage = stageFor(b)
    const possible = roster(b).filter((c) => !b.player.used.includes(c.id))
    const habits = tendencies(b.player.used, b.enemy.used)
    const choose = () =>
      (stage.master || stage.light || stage.tier === 'crown' || stage.tier === 'draft' ? masterDecision : decide)({
        stage,
        turn: b.turn,
        player: publicSide(b.player),
        enemy: publicSide(b.enemy),
        possible,
        habits,
        hand: b.enemy.hand.map(asCard),
        canSwap: !b.enemySwapped && b.enemy.pile.length > 0,
        legacy: !!b.light && b.ticketVersion !== 2,
      })
    let action = choose()
    if (action.type === 'swap') {
      b.enemySwapped = true
      swap(b.enemy, action.index)
      event(b, events, { type: 'swap', side: 'enemy', text: stage.name + '更换了 1 张牌' })
      action = choose()
    }
    if (action.type === 'pass') {
      event(b, events, { type: 'pass', side: 'enemy', text: stage.name + '保留手牌，让出本局' })
      closeRound(b, 'player', '敌方让局', events)
    } else b.intent = b.enemy.hand[action.index]
  }
  function hint(b) {
    if (b.phase === 'done') return null
    if (b.phase === 'round') return { type: 'next', index: 0, text: '保留余牌，进入下一局' }
    const hand = b.player.hand.map(asCard)
    const choices = hand.map((move, index) => {
      const assess = boost => {
        const result = preview(b, index, boost)
        return { index, move, result, boost, score:rate(result,b.player,b.enemy,move,hand,b.turn,'',true,!!b.light) }
      }
      const normal = assess(false)
      if (b.player.energy !== energy.max) return normal
      const raised = assess(true)
      return raised.score > normal.score ? raised : normal
    })
    choices.sort((a, b) => b.score - a.score)
    const { index, result, move, score } = choices[0]
    const canSwap = !b.swapped && b.player.pile.length > 0
    if (!b.light && !b.enemy.wins && choices.every((c) => c.result.winner === 'enemy')) {
      // 本拍打哪张都会输。先换低价值牌，避免把留给下一局的绝技放回牌底。
      const cheap = choices.reduce((a, c) => potential(c.move) < potential(a.move) ? c : a)
      if (canSwap) return { type: 'swap', index: cheap.index, text: '换下' + cheap.move.name + '，保留强牌再试一次' }
      // 让局也会让敌人保住亮出的强招。手牌多于三张时，留牌还会挤掉下局的补牌。
      const intent = cards[b.intent]
      if (hand.length > HAND - 3 || potential(cheap.move) <= potential(intent) - 1.5)
        return { type: 'play', index: cheap.index, ...(cheap.boost ? {boost:true} : {}), trade: true, text: '本局难守，留强牌，耗掉敌方「' + intent.name + '」' }
      return { type: 'pass', index, text: '本局难守，建议让局，保留手牌' }
    }
    // 前三关的新手首通仍是 v1。复战、固定残局与缺少开战进度的旧档沿用原提示。
    const ordinary = b.version === 2 ||
      (b.version === 1 && b.stageId < energy.unlock && b.startCleared === b.stageId - 1)
    if (score < -5 && canSwap) {
      if (ordinary && b.enemy.wins && choices.every(c => c.result.winner === 'enemy')) {
        // 按公开牌表复核全部未出牌，普通、强化任一有机会就保留换牌建议。
        const available = roster(b).filter(c => !b.player.used.includes(c.id))
        const frame = { ...view(b), hand: available }
        const saves = (i, use) => rehearse(frame, i, use).winner !== 'enemy'
        const canHold = available.some((_, i) => saves(i, false) || (b.player.energy === energy.max && saves(i, true)))
        if (available.length && !canHold)
          return { type: 'play', index, trade: true, text: '换牌也守不住本局，战后可回看战报' }
      }
      const worst = choices[choices.length - 1]
      return { type: 'swap', index: worst.index, text: '试着换下' + worst.move.name + '，寻找更好的对策' }
    }
    // 普通远征 0 比 1 时先守住本局。其他玩法仍只在能拿下整场或本更时提示。
    const behind = ordinary && !b.player.wins && b.enemy.wins === 1
    const closingMatch = (b.player.wins || b.light) &&
      (b.version === 2 || b.version === 4 && b.ticketVersion === 2 || b.version === 5 && b.tier === 'spar')
    if (!result.winner && b.turn === TURNS - 1 && (behind || closingMatch)) {
      const shown = view(b)
      const line = closing({ ...shown, index, boost: choices[0].boost }, shown.stage.cards, b.enemy.used, rehearse)
      if (line && behind) {
        const first = line.boost ? '强化' : b.player.energy === energy.max ? '留能出' : '先出'
        line.text = first + '「' + hand[line.index].name + '」，末拍有牌能扳回本局'
      }
      if (line) return { type: 'play', ...line }
    }
    const note =
      result.winner === 'player'
        ? '拿下本局'
        : result.player.tags[0] || (move.charge ? '蓄力准备下一拍' : move.shield ? '架盾迎击' : '压低对方生命')
    const use = choices[0].boost
    const intent = use ? '强化 · ' : b.player.energy === energy.max ? '留能 · ' : ''
    return { type: 'play', index, ...(use ? {boost:true} : {}), text: intent + move.name + ' · ' + note }
  }
  const integer = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi
  function validSide(s, list) {
    return (
      s &&
      integer(s.wins, 0, 2) &&
      s.maxHp === HP &&
      integer(s.hp, 0, HP) &&
      integer(s.shield, 0, 60) &&
      integer(s.charge, 0, 10) &&
      (s.last === '' || (typeof s.last === 'string' && Object.hasOwn(strong, s.last))) &&
      [s.hand, s.pile, s.used].every(Array.isArray) &&
      s.hand.length <= HAND &&
      s.hand.length + s.pile.length + s.used.length === list.length &&
      s.hand.concat(s.pile, s.used).every((id) => typeof id === 'string' && cards[id]) &&
      s.hand.concat(s.pile, s.used).sort().join('|') ===
        list
          .map((c) => c.id)
          .sort()
          .join('|')
    )
  }
  function validBattle(b, p, owned, st) {
    if (
      !b ||
      Object.hasOwn(b, 'light') ||
      !(b.version === 1 || (b.version === 2 && b.stageId >= energy.unlock) || b.version === 3) ||
      (b.version === 3
        ? b.master !== true || !masterStage(b.stageId) || b.stageId > p.cleared
        : Object.hasOwn(b, 'master')) ||
      !current(p, b) ||
      !integer(b.stageId, 1, Math.min(stages.length, p.cleared + 1)) ||
      !integer(b.turn, 1, TURNS) ||
      !integer(b.round, 1, 3) ||
      !integer(b.bonus, 0, 2) ||
      !integer(b.seed, 0, 4294967295) ||
      !validDeck(b.deck, p.cleared) ||
      !sameMix(p, b) ||
      !validTeam(b.team, owned) ||
      (b.relic !== undefined && !relicOf(b.relic)) ||
      b.duet!==p.duet ||
      (b.duet!==undefined && (b.relic!==undefined || b.reserve!==undefined || !validDuet(st,b.duet,b.team))) ||
      (b.reserve !== undefined && (b.relic !== undefined || !validReserve(b.reserve, b.team, p.cleared, owned, st))) ||
      typeof b.swapped !== 'boolean' ||
      typeof b.enemySwapped !== 'boolean' ||
      typeof b.reason !== 'string' ||
      !Array.isArray(b.log) ||
      b.log.length > 28 ||
      b.log.some((v) => typeof v !== 'string') ||
      (b.tactics !== undefined &&
        (!b.tactics ||
          typeof b.tactics !== 'object' ||
          Array.isArray(b.tactics) ||
          Object.keys(b.tactics).some((id) => !b.team.includes(+id) || !variant(id, b.tactics[id])))) ||
      !validSide(b.player, roster(b)) ||
      !validSide(b.enemy, stageFor(b).cards) ||
      b.player.used.length !== b.enemy.used.length ||
      b.player.hand.length !== b.enemy.hand.length
    )
      return false
    const won = b.player.wins + b.enemy.wins
    if (b.master && !b.player.hp && !b.enemy.hp) {
      const x = b.overkill
      if (!x || Array.isArray(x) || Object.keys(x).length !== 2 ||
          !integer(x.player, 0, 60) || !integer(x.enemy, 0, 60)) return false
    } else if (Object.hasOwn(b, 'overkill')) return false
    if (!roundConsistent(b) || !validTrace(b,roster(b).map(c=>c.id),cards)) return false
    const passed = b.reason.endsWith('让局')
    const played = b.turn - (b.phase === 'play' || passed ? 1 : 0)
    for (const side of [b.player, b.enemy]) {
      if (b.version >= 2 ? !validEnergy(side.energy, side.used.length)
          : Object.hasOwn(side, 'energy')) return false
      if (side.last !== (played ? cards[side.used[side.used.length - 1]].element : '')) return false
    }
    if (b.phase === 'play') {
      return (
        !b.reason &&
        b.winner === null &&
        b.roundWinner === null &&
        won === b.round - 1 &&
        b.player.wins < 2 &&
        b.enemy.wins < 2 &&
        b.player.hp > 0 &&
        b.enemy.hp > 0 &&
        b.enemy.hand.includes(b.intent) &&
        b.player.hand.length > TURNS - b.turn &&
        b.enemy.hand.length > TURNS - b.turn
      )
    }
    if (!['player', 'enemy'].includes(b.roundWinner) || !b[b.roundWinner].wins || won !== b.round || b.intent !== null)
      return false
    return b.phase === 'done'
      ? b.winner === b.roundWinner && b[b.winner].wins === 2
      : b.phase === 'round' && b.winner === null && b.player.wins < 2 && b.enemy.wins < 2
  }
  const {review,rehearse}=playback(cards,preview,roster)
  const marks=createMarks(strong,rehearse)
  function reviewDeck(f) {
    if (!f || !f.intent || !Number.isInteger(f.stageId)) return null
    if(f.tier==='draft' && !Array.isArray(f.selection?.enemy))return null
    return stageFor({ ...f, version: f.tier ? 5 : f.master ? 3 : 2 })?.cards
  }
  function closingReview(frames) {
    const recipe = Array.isArray(frames) && reviewDeck(frames.at(-1))
    return recipe ? lastPair(frames, recipe, rehearse) : null
  }
  function closeTable(frames, at, index, boost) {
    const recipe = Array.isArray(frames) && reviewDeck(frames[at])
    return recipe ? replyTable(frames, at, recipe, rehearse, index, boost) : null
  }
  function normalize(save, owned = [1, 2], st) {
    const p = initial()
    if (!save) return p
    if (integer(save.cleared, 0, stages.length)) p.cleared = save.cleared
    keepsake.absorb(p,save)
    if (integer(save.sequence, 0, Number.MAX_SAFE_INTEGER - 1)) p.sequence = save.sequence
    if (validTeam(save.team, owned)) {
      p.team = save.team.slice()
      if (save.relic === undefined && validReserve(save.reserve, p.team, p.cleared, owned, st)) p.reserve = save.reserve
    }
    if (validDeck(save.deck, p.cleared)) {
      p.deck = save.deck
      if (validMix(save.deck, save.mix, p.cleared)) p.mix = save.mix.slice()
    }
    if (relicOf(save.relic)) p.relic = save.relic
    if (!p.relic && !p.reserve && validDuet(st,save.duet,p.team)) p.duet=save.duet
    if (save.tactics && !Array.isArray(save.tactics) && Array.isArray(owned)) {
      for (const id of [1, 2, 3]) {
        const key = save.tactics[id]
        if (variant(id, key) && owned.includes(id) && (!st || !['arc','bay'].includes(key) || readHome(st,id,key)))
          (p.tactics ??= {})[id] = key
      }
    }
    if (Array.isArray(save.earned)) {
      const earned = [...new Set(save.earned.filter((id) => typeof id === 'string' && cards[id]?.kind === '结契'))]
      if (earned.length) p.earned = earned
    }
    if (Array.isArray(save.trophies)) {
      const trophies = [...new Set(save.trophies.filter(id=>isMaster(id)&&id<=p.cleared))]
      if (trophies.length) p.trophies = trophies
      if (trophies.includes(save.trim)) p.trim = save.trim
    }
    if (validBattle(save.battle, p, owned, st)) {
      p.battle=save.battle
      // Never replace an actual board with a projection. A trace that
      // disagrees with it remains unavailable after a later round reset.
      if (p.battle.trace && !review(p.battle).length) {
        p.battle={ ...p.battle }
        delete p.battle.trace
      }
    }
    // Independent unlocks arrive in different orders. Keep that order on
    // re-entry for byte-stable exports, but take values only from the
    // validated record above. Add any missing defaults from older saves.
    const existing=Object.keys(save).filter(k=>Object.hasOwn(p,k))
    return Object.assign(Object.fromEntries(existing.map(k=>[k,p[k]])),p)
  }
  function wearTrim(p, id) {
    if (!p || p.battle || (id!==0 && (!isMaster(id) || !Array.isArray(p.trophies) || !p.trophies.includes(id) ||
        !integer(p.cleared,id,stages.length)))) return false
    if (id) p.trim = id
    else delete p.trim
    return true
  }
  const relay = createRelay({ patrol, supply, bonus, initial, equipDeck, equip, equipRelic, equipReserve, equipDuet,
    heroCards, deckCards, view, act, review })
  const rival = createRival({ heroes, roster, equipDeck, equip, act, validTeam,
    pool:decks.flatMap(d=>d.cards),
    choose:(offer,mine,theirs)=>draftIndex(offer,mine,theirs,strong,potential),
    launch(st, foe, seed, selection) {
    const p = st.campaign
    return deal(p, foe.id, p.team, p.deck, st.pool.owned, seed, undefined, st, true, false, {rival:foe, shield:0,selection})
  } })
  window.Campaign = {
    drawCount,
    keepsake,
    marks,
    relay,
    rival,
    league: createLeague(rival),
    harbor:createHarbor({resolve,rival,initial,equipDeck,equip,equipReserve,equipRelic,equipDuet,heroCards,deckCards}),
    formation:createFormation({initial,equipDeck,equip,equipReserve,equipRelic,equipDuet,recruit,heroCards,deckCards}),
    sparring:createSparring(cards,stages,rehearse),
    backplay:createBackplay({view,act,hint,preview,review}),
    encore:createEncore({initial,challenge,view,act,preview}),
    watchbook: createWatchbook(relay),
    review,
    rehearse,
    closingReview,
    closeTable,
    wearTrim,
    equipDeck,
    weave: Object.freeze({ unlock: mixUnlock, make: makeMix, info: mixInfo }),
    energy,
    challenge,
    masters,
    masterStage,
    chapters,
    stages,
    heroes,
    decks,
    recruit,
    tactics,
    homeward:createHomeward(cards,rehearse),
    equip,
    heroCards,
    relics,
    equipRelic,
    duets:Object.freeze({
      ids:duetIds.slice(),crew:duetCrew,team:teamDuet,open:duetOpen,heard,remember:rememberDuet,equip:equipDuet,arrange:arrangeDuet,
      card:id=>duetIds.includes(id)?cards['pair'+id]:null,
      effect(id,last){const x=duetEffect(id,last);return x?bonusName(x):''},
    }),
    reserves,
    equipReserve,
    reserveCard,
    canReserve,
    deckCards,
    strong,
    link,
    rules,
    bonus,
    initial,
    normalize,
    start,
    view,
    act,
    preview,
    hint,
    finish,
    quit,
  }
})()
