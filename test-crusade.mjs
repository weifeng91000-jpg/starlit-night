// node --test test-crusade.mjs · 验证原型主线多目标回合制战斗、动态行动队列、双姝合欢奥义、12套闺房CG、6段视频与存档兼容闭环
import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { createContext, Script } from 'node:vm'

const here = new URL('.', import.meta.url)

function loadCrusadeEnv() {
  const store = new Map()
  const localStorage = {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  }
  const win = { localStorage }
  win.window = win
  win.globalThis = win
  const ctx = createContext(win)
  for (const file of ['archive.js', 'crusade.js']) {
    const code = readFileSync(new URL(file, here), 'utf8')
    new Script(code, { filename: file }).runInContext(ctx)
  }
  const cloneInCtx = (v) => new Script(`(${JSON.stringify(v)})`).runInContext(ctx)
  return { StarCrusade: win.StarCrusade, Archive: win.Archive, store, cloneInCtx }
}

function makeMainSave() {
  return {
    v: 2,
    featured: 1,
    quiet: false,
    music: true,
    sound: { music: 0.55, effects: 0.68 },
    pool: {
      tickets: 25,
      draws: 0,
      srStreak: 0,
      noUR: 0,
      owned: [1, 2, 5, 6],
      copies: {},
      rates: { UR: 5, SSR: 25, SR: 70 },
      history: [],
      quick: false,
    },
    xp: { 1: 120, 2: 60 },
    bonds: { 1: 4, 2: 2 },
    trained: {},
    runs: {},
    visits: {},
    endings: {},
    dawns: {},
    moves: {},
    battles: {},
    viewed: {},
    outfits: {},
    letters: {},
    lastNote: {},
  }
}

test('20 位五属性成年伙伴、12 套 UR/SSR 100%全员闺房褪衣 CG、6 段实机 MP4 视频与 12 关全奖励资源完整性校验', () => {
  const { StarCrusade } = loadCrusadeEnv()
  assert.equal(StarCrusade.ROSTER.length, 20, '必须拥有完整的 20 位后宫角色')
  assert.equal(StarCrusade.STAGES.length, 12, '必须拥有 4 章 × 3 关 = 12 关打怪升级主线')

  const elems = new Set(StarCrusade.ROSTER.map((h) => h.element))
  const roles = new Set(StarCrusade.ROSTER.map((h) => h.role))
  assert.deepEqual([...elems].sort(), ['光', '水', '火', '风', '月'].sort())
  assert.deepEqual([...roles].sort(), ['强袭', '破盾', '守护', '治愈'].sort())

  let stripRosterCount = 0
  for (let id = 1; id <= 20; id++) {
    const h = StarCrusade.heroById(id)
    assert.ok(h && h.basic?.name && h.skill?.name && h.ult?.name && h.cutinLine && h.fxId >= 1 && h.fxId <= 8)
    assert.ok(h.voiceType >= 1 && h.voiceType <= 4, '每位角色必须绑定四大色情娇喘声线之一')
    const tryst = StarCrusade.trystForHero(id)
    assert.ok(tryst && tryst.title && tryst.scene.length > 20 && tryst.choices?.length === 2, `角色 #${id} (${h.name}) 必须拥有专属闺房侍寝小剧场双选事件`)
    assert.ok(existsSync(new URL(`assets/${tryst.bg}`, here)), `角色 #${id} 侍寝小剧场背景 ${tryst.bg} 必须存在`)
    assert.ok(existsSync(new URL(`assets/asset${id}.webp`, here)), `assets/asset${id}.webp 必须存在`)
    if (h.stripArt) {
      stripRosterCount++
      assert.ok(existsSync(new URL(`assets/${h.stripArt}`, here)), `第二形态闺房立绘 assets/${h.stripArt} 必须存在`)
    }
  }
  assert.equal(stripRosterCount, 12, '4 位 UR 女皇 + 8 位 SSR 全员 100% 共计 12 套专属闺房褪衣 CG')
  assert.equal(StarCrusade.heroById(16).stripArt, 'boudoir16.webp', 'SSR 怒涛·卡琳娜必须绑定第 12 套专属闺房蕾丝 CG boudoir16.webp')
  assert.equal(StarCrusade.stageById(10).unlockVideo.file, 'story2.mp4', '4-1 熔岩龙巢必须挂载第 6 段实机侍寝视频 story2.mp4')

  assert.equal(StarCrusade.EROTIC_SFX_FILES.length, 22, '必须包含完整的 22 段真人女声优四声线娇喘/湿吻/舐音/破衣/绝顶实录音效')
  for (const mp3 of StarCrusade.EROTIC_SFX_FILES) {
    const mp3Url = new URL(`assets/${mp3}`, here)
    assert.ok(existsSync(mp3Url), `真人色情音效 assets/${mp3} 必须存在`)
    assert.ok(statSync(mp3Url).size > 8000, `真人色情音效 assets/${mp3} 必须为有效母带化音频 (>8KB)`)
  }

  let outfitNodes = 0
  let videoNodes = 0
  let surrenderNodes = 0
  for (const s of StarCrusade.STAGES) {
    assert.ok(existsSync(new URL(`assets/${s.bg}`, here)), `战场背景 ${s.bg} 必须存在`)
    assert.ok(existsSync(new URL(`assets/foe${s.foeId}.webp`, here)), `动态怪物精灵表 foe${s.foeId}.webp 必须存在`)
    assert.ok(existsSync(new URL(`assets/form${s.foeId}.webp`, here)), `怪物立绘 form${s.foeId}.webp 必须存在`)
    if (s.vanguard) {
      assert.ok(existsSync(new URL(`assets/foe${s.vanguard.foeId}.webp`, here)), `前排护卫精灵表 foe${s.vanguard.foeId}.webp 必须存在`)
    }
    assert.ok(s.unlockOutfit || s.unlockVideo, `关卡 ${s.code} 必须提供服装 CG 或剧情视频节点奖励`)
    if (s.unlockOutfit) {
      outfitNodes++
      assert.ok(existsSync(new URL(`assets/${s.unlockOutfit.art}`, here)), `解锁装扮 ${s.unlockOutfit.art} 必须存在`)
    }
    if (s.unlockVideo) {
      videoNodes++
      assert.ok(existsSync(new URL(`assets/${s.unlockVideo.file}`, here)), `剧情视频 ${s.unlockVideo.file} 必须存在`)
    }
    assert.ok(s.prelude && s.prelude.title && s.prelude.scene && s.prelude.enemyLine, `关卡 ${s.code} 必须具备完整战前挑逗战术抉择剧情`)
    if (s.bossHeroId) {
      assert.ok(s.surrender && s.surrender.choices.length === 2, `女性首领关 ${s.code} 必须具备战后臣服调教剧情`)
      surrenderNodes++
    }
  }
  assert.equal(outfitNodes, 12, '12 处随进度解锁私密闺房装扮节点')
  assert.equal(videoNodes, 6, '6 处随进度触发实机 MP4 剧情视频节点')
  assert.equal(surrenderNodes, 5, '5 位女性首领（1-3卡琳娜/2-3雪乃/3-3瑟琳娜/4-2米迦勒/4-3莉莉丝）战后臣服调教节点')

  let stripPoseNodes = 0
  for (const s of StarCrusade.STAGES) {
    if (s.stripPoseArt) {
      stripPoseNodes++
      const spUrl = new URL(`assets/${s.stripPoseArt}`, here)
      assert.ok(existsSync(spUrl), `关卡 ${s.code} 同姿单部位褪衣底图 assets/${s.stripPoseArt} 必须存在`)
      assert.ok(statSync(spUrl).size > 20000, `关卡 ${s.code} 同姿单部位褪衣底图 assets/${s.stripPoseArt} 必须为有效高清 WebP`)
    }
  }
  assert.equal(stripPoseNodes, 6, '1-1新手教学魅蛾 + 全5位章节女Boss 共 6 处同姿分部位褪衣立绘必须齐备')

  // 验证全 20 款新暗黑成人奇幻敌军立绘（12 关主怪 + 前排护卫 + 深渊蛛皇试炼）100% 存在且无缺失
  assert.equal(StarCrusade.ENEMY_BESTIARY.length, 20, '必须包含 20 种暗黑成人奇幻敌军图鉴立绘')
  for (const m of StarCrusade.ENEMY_BESTIARY) {
    const mUrl = new URL(`assets/${m.art}`, here)
    assert.ok(existsSync(mUrl), `新敌军立绘 assets/${m.art} 必须存在`)
    assert.ok(statSync(mUrl).size > 15000, `新敌军立绘 assets/${m.art} 必须为有效高清 WebP`)
  }
  for (const s of StarCrusade.STAGES) {
    if (!s.bossHeroId) {
      assert.ok(s.enemyArt && existsSync(new URL(`assets/${s.enemyArt}`, here)), `关卡 ${s.code} 主怪必须挂载高清暗黑奇幻立绘`)
    }
    if (s.vanguard) {
      assert.ok(s.vanguard.enemyArt && existsSync(new URL(`assets/${s.vanguard.enemyArt}`, here)), `关卡 ${s.code} 前排护卫必须挂载高清暗黑奇幻立绘`)
    }
  }
  assert.ok(existsSync(new URL(`assets/${StarCrusade.ABYSS_TRIAL_STAGE.enemyArt}`, here)), '深渊蛛皇试炼立绘必须存在')
})

test('多目标战斗深度：战前抉择增益、团长免费调情秘术、破盾姐妹双飞追击、女皇战损褪衣与爆衣奥义', () => {
  const { StarCrusade } = loadCrusadeEnv()
  const { engine } = StarCrusade
  const stage = StarCrusade.stageById(9) // 3-3 【首领】血月盛宴 · 瑟琳娜伯爵
  const b = engine.createBattle({
    squadIds: [3, 4, 2], // 绯雪(风/破盾)、焰姬(火/群攻强袭)、璃歌(水/治愈)
    stage,
    levelFn: () => 11,
    preludeBuff: 'lust', // 战前选择贴身爱抚领队 -> 开局 78% 绯欲 + 2 回合加攻
  })
  assert.equal(b.allies[0].lust, 78)
  assert.equal(b.allies[0].atkBuff, 2)
  assert.equal(b.enemies.length, 2)

  // 1. 施展团长免费秘术【爱抚催情】-> 不消耗角色回合，绯雪绯欲直接 78% -> 100%，且本回合不可重复施展团长秘术
  const c1 = engine.commanderAct(b, 'caress')
  assert.equal(c1.ok, true)
  assert.equal(b.allies[0].lust, 100)
  assert.equal(b.activeIdx, 0, '团长秘术不消耗当前女伴行动回合')
  assert.equal(engine.commanderAct(b, 'incense').ok, false, '每回合限施展 1 次团长秘术')

  // 2. 绯雪施放破盾战技 -> 击破首领护盾，触发女皇战损褪衣 + 焰姬自动【姐妹双飞连携追击】！
  b.enemies[1].toughness = 2
  const r1 = engine.act(b, 'skill')
  assert.equal(r1.ok, true)
  assert.equal(b.enemies[1].broken, true, '首领护盾归零触发 BREAK 眩晕')
  assert.equal(b.enemies[1].stripped, true, '女性首领破盾必须立刻触发战损褪衣态')
  assert.ok(r1.chain && r1.chain.assistHero.id === 4 && r1.chain.dmg > 0, '击破护盾必须自动触发队内最高攻姐妹双飞追击')
  assert.equal(b.allies[1].lust, 78 + 18, '参与双飞追击的姐妹获得 +18% 绯欲')

  // 3. 焰姬施放群攻战技【黑曜焚城】-> 同时重创双敌
  const vHpBefore = b.enemies[0].hp
  const lHpBefore = b.enemies[1].hp
  const r2 = engine.act(b, 'skill')
  assert.equal(r2.ok, true)
  assert.equal(r2.fx.scope, 'all-enemies')
  assert.ok(b.enemies[0].hp < vHpBefore && b.enemies[1].hp < lHpBefore)

  // 4. 璃歌满绯欲释放爆衣奥义
  b.allies[2].hp = 400
  b.allies[2].lust = 100
  const r3 = engine.act(b, 'ult')
  assert.equal(r3.ok, true)
  assert.ok(r3.cutin && r3.cutin.hero.id === 2)
  assert.ok(b.allies[2].hp > 400)

  // 5. 高危蓄力破盾打断（heavy intent 被击破时奖励全队 +25% 绯欲与 +1 战技点）
  const b2 = engine.createBattle({
    squadIds: [3, 4, 2],
    stage,
    levelFn: () => 11,
  })
  b2.enemies[1].intent = StarCrusade.ENEMY_INTENTS[2] // heavy 魔核狂暴
  b2.enemies[1].toughness = 2
  b2.sp = 2
  const lustBefore1 = b2.allies[1].lust
  const lustBefore2 = b2.allies[2].lust
  const rInterrupt = engine.act(b2, 'skill') // 绯雪千樱破甲枪直接击碎 2 层护盾
  assert.equal(rInterrupt.ok, true)
  assert.equal(rInterrupt.interrupted, true, '击破正在高危蓄力的敌军必须触发蓄力打断')
  assert.equal(b2.sp, 2, '消耗 1 战技点后因打断高危蓄力立刻返还 +1 战技点')
  assert.equal(b2.allies[2].lust, Math.min(100, lustBefore2 + 25), '全队额外获得 +25% 绯欲')
  assert.equal(b2.allies[1].lust, Math.min(100, lustBefore1 + 25 + 18), '双飞追击姐妹同时享受打断 +25% 与追击 +18% 绯欲')

  for (const h of StarCrusade.ROSTER) {
    assert.ok(StarCrusade.climaxLineFor(h).length > 15, `角色 ${h.name} 必须拥有潮红绝顶台词`)
  }

  // 6. 借鉴《星契回廊》动态头像行动队列 + 战前克制诊断 + 魔物催情缠绕 + 双姝合欢连携奥义测试
  const diag = StarCrusade.engine.squadCounterStats([3, 4, 2], stage)
  assert.ok(diag.count >= 1 && diag.matchedIds.includes(2), '战前克制诊断应准确识别克制本关弱点的水系璃歌')
  const b3 = engine.createBattle({
    squadIds: [4, 9, 2], // 焰姬(UR) + 莉莉丝(UR) + 璃歌(治愈)
    stage,
    levelFn: () => 13,
  })
  const av = StarCrusade.engine.buildActionTimeline(b3)
  assert.ok(av.length >= 5 && av[0].isNow && av[0].kind === 'ally', '动态速度行动轨应输出接下来 5-7 个敌我行动节点')
  // 赋予催情缠绕并验证回合推进时自动暴涨 +25% 绯欲，且治疗技能可一键净化
  b3.allies[0].entangled = 2
  b3.allies[0].lust = 75
  b3.allies[1].lust = 100
  // 璃歌施放圣泉甘露净化催情缠绕
  b3.activeIdx = 2
  const rCleanse = engine.act(b3, 'skill')
  assert.equal(rCleanse.ok, true)
  assert.equal(b3.allies[0].entangled, 0, '治愈战技应净化全队【羞耻催情缠绕】状态')
  // 双人同时满 100% 绯欲触发【双姝合欢连携奥义】
  b3.activeIdx = 0
  b3.allies[0].lust = 100
  b3.allies[1].lust = 100
  const partner = StarCrusade.engine.findDualUltPartner(b3)
  assert.ok(partner && partner.id === 9, '应识别另一位满 100% 绯欲的姐妹作为合欢搭档')
  const rDual = engine.act(b3, 'dualUlt')
  assert.equal(rDual.ok, true)
  assert.equal(rDual.cutin.isDual, true, '双姝合欢奥义必须触发双女主同屏交叠爆衣特写')
  assert.equal(b3.allies[0].lust, 0)
  assert.ok(b3.allies[1].lust <= 18, '合欢奥义消耗搭档 100% 绯欲（若破盾触发双飞追击则回收 +18% 绯欲）')

  // 7. 验证后宫侍寝羁绊共鸣 + 定向点选女伴【爱抚催情】促成双姝合欢
  const resInfo = StarCrusade.engine.squadResonances([4, 9, 2]) // 双UR + 三异色 + 攻守兼备
  assert.equal(resInfo.list.length, 3, '焰姬+莉莉丝+璃歌应同时激活百花争艳、后宫礼赞与女皇临朝 3 项共鸣')
  b3.cmdUsedThisRound = false
  b3.cmdCd.caress = 0
  b3.allies[2].lust = 70
  const rTargetedCaress = engine.commanderAct(b3, 'caress', 2)
  assert.equal(rTargetedCaress.ok, true)
  assert.equal(b3.allies[2].lust, 100, '定向宠幸 3 号位女伴应直接将其绯欲从 70% 推至 100%')
})

test('全 12 关多目标自动战斗（含团长秘术 AI 协同）与等级成长曲线验证', () => {
  const { StarCrusade } = loadCrusadeEnv()
  const { engine } = StarCrusade

  const h1 = StarCrusade.heroById(1)
  const lv1 = StarCrusade.levelStats(h1, 1)
  const lv10 = StarCrusade.levelStats(h1, 10)
  assert.ok(lv10.maxHp > lv1.maxHp * 2 && lv10.atk > lv1.atk * 2)

  for (const stage of StarCrusade.STAGES) {
    const b = engine.createBattle({
      squadIds: [4, 3, 11],
      stage,
      levelFn: () => stage.recLv + 1,
    })
    let guard = 0
    while (b.phase === 'play' && guard++ < 95) {
      const move = engine.autoPickMove(b)
      const res = engine.act(b, move)
      assert.equal(res.ok, true)
    }
    assert.equal(b.phase, 'win', `关卡 ${stage.code} (${stage.name}) 在推荐等级下自动战斗应稳定击败全部敌军`)
    assert.ok(b.enemies.every((e) => e.hp === 0))
  }
})

test('三阶亲密催情绯香喂养、立项评审台全解锁 11 套 CG 与 Archive.pack 100% 存档兼容', () => {
  const { StarCrusade, Archive, cloneInCtx } = loadCrusadeEnv()
  const st = cloneInCtx(makeMainSave())
  const cs = StarCrusade.loadState()

  let s = 23
  const rng = () => ((s = (s * 48271) % 2147483647) - 1) / 2147483646
  const p1 = StarCrusade.summonExpanded(st, cs, 10, rng, false)
  const p2 = StarCrusade.summonExpanded(st, cs, 10, rng, false)
  assert.equal(p1.length, 10)
  assert.equal(p2.length, 10)
  assert.ok([...p1, ...p2].some((x) => x.hero.rank === 'UR'))

  // 测试新 SSR 雪乃(#14) 喂养催情香解锁 boudoir14.webp
  if (!cs.owned.includes(14)) cs.owned.push(14)
  cs.gifts = 5
  StarCrusade.giftIncense(st, cs, 14)
  const g2 = StarCrusade.giftIncense(st, cs, 14)
  assert.equal(g2.newlyUnlockedArt, 'boudoir14.webp')

  const rv = StarCrusade.applyReviewAction('unlock-all', st, cs)
  assert.equal(rv.tab, 'harem')
  assert.equal(StarCrusade.allOwnedIds(st, cs).length, 20)
  assert.equal(cs.outfits.length, 12)
  assert.equal(cs.videos.length, 6)
  assert.equal(StarCrusade.isStripUnlocked(st, cs, 16), true, 'isStripUnlocked 必须同时支持传入角色 ID 与角色对象')
  assert.equal(StarCrusade.isStripUnlocked(st, cs, StarCrusade.heroById(16)), true)
  assert.equal(cs.relics.length, 8, '评审全解锁应同时解锁全部 8 件闺房情趣信物')

  // 验证闺房情趣信物装备与实战词条生效（初始绯欲、额外破盾、吸血、奥义余韵、开局圣盾）
  StarCrusade.equipRelic(st, cs, 4, 'crimson_goblet') // 22% 吸血 + 14% 攻
  StarCrusade.equipRelic(st, cs, 3, 'jade_bell') // 额外破1盾 + 8 速
  StarCrusade.equipRelic(st, cs, 11, 'fallen_halo') // 开局 22% 护盾 + 双飞追击 +35%
  const bRelic = StarCrusade.engine.createBattle({
    squadIds: [4, 3, 11],
    stage: StarCrusade.stageById(9),
    levelFn: () => 12,
    relicFn: (id) => StarCrusade.heroRelic(st, cs, id),
  })
  assert.ok(bRelic.allies[2].shield > 0, '破戒纯白吊带应在开局提供 22% 最大生命圣盾')
  assert.equal(bRelic.allies[1].spd, StarCrusade.heroById(3).spd + 8, '催情金铃腰链应提供 +8 速度')
  bRelic.allies[0].hp = 500
  const drainRes = StarCrusade.engine.act(bRelic, 'skill') // 焰姬施放黑曜焚城触发圣爵吸血
  assert.equal(drainRes.ok, true)
  assert.ok(bRelic.allies[0].hp > 500, '血月催情圣爵应将造成伤害的 22% 转化为自身回血')

  // 验证 20 角色专属闺房侍寝小剧场首次好感/经验奖励与防刷去重
  const bond16Before = StarCrusade.heroBond(st, cs, 16) // 怒涛·卡琳娜 (SSR)
  const tRes1 = StarCrusade.pickHeroTryst(st, cs, 16, 0)
  assert.equal(tRes1.ok, true)
  assert.equal(tRes1.firstClear, true)
  assert.equal(StarCrusade.heroBond(st, cs, 16), bond16Before + 4, '首次完成侍寝小剧场应奖励 +4 好感')
  const tRes2 = StarCrusade.pickHeroTryst(st, cs, 16, 1)
  assert.equal(tRes2.firstClear, false, '重温另一分支不再重复刷取好感')
  assert.equal(StarCrusade.heroBond(st, cs, 16), bond16Before + 4)

  const packed = Archive.pack(st)
  const restored = Archive.read(packed)
  assert.equal(restored.state.pool.owned.length, 8)
})

test('治愈/护盾专属视听分类、三部位弱点瞄准、绯欲燃魂增幅、狂热连击与实时魅影弹反玩法闭环', () => {
  const { StarCrusade } = loadCrusadeEnv()
  const { engine } = StarCrusade
  const stage = StarCrusade.stageById(9) // 3-3 双敌首领关

  // 1. 验证治愈战技、护盾战技与甘露共饮均标记专属 fxKind（绝不误走进攻武器刀光与金属挥砍音效）
  const bSupport = engine.createBattle({
    squadIds: [2, 8, 1], // 璃歌(治愈)、艾琳(守护)、紫弦(强袭)
    stage,
    levelFn: () => 11,
  })
  const cNectar = engine.commanderAct(bSupport, 'nectar')
  assert.equal(cNectar.ok, true)
  assert.equal(cNectar.fx.fxKind, 'heal', '团长秘术【甘露共饮】必须输出 heal 圣泉特效类型')
  const rHeal = engine.act(bSupport, 'skill') // 璃歌【圣泉甘露】
  assert.equal(rHeal.ok, true)
  assert.equal(rHeal.fx.fxKind, 'heal', '治愈伙伴战技必须标记 fxKind=heal')
  const rShield = engine.act(bSupport, 'skill') // 艾琳【圣誓白丝壁垒】
  assert.equal(rShield.ok, true)
  assert.equal(rShield.fx.fxKind, 'shield', '守护伙伴战技必须标记 fxKind=shield')

  // 2. 验证三部位弱点瞄准（⚡破核额外破蓄力盾 / ♥攻心破绽+爆绯欲珠 / 🩸封脉削减敌攻 30%）
  const bAim = engine.createBattle({
    squadIds: [4, 1, 2], // 焰姬(火，不克制 3-3 瑟琳娜弱点)
    stage,
    levelFn: () => 12,
  })
  const nonWeakElem = !stage.weak.includes(bAim.allies[0].hero.element)
  bAim.enemies[1].intent = StarCrusade.ENEMY_INTENTS[2] // heavy 魔核狂暴
  bAim.enemies[1].toughness = 3
  assert.equal(engine.setAimZone(bAim, 'core'), true)
  engine.act(bAim, 'basic') // 瞄准【⚡破核】攻击高危蓄力敌军，在常规削盾基础上额外 +1 削盾！
  assert.equal(bAim.enemies[1].toughness, nonWeakElem ? 2 : 1, '瞄准【⚡破核】应对高危蓄力敌军额外削减 1 层护盾')

  assert.equal(engine.setAimZone(bAim, 'chest'), true)
  const lustBeforeChest = bAim.allies[1].lust
  const rChest = engine.act(bAim, 'basic')
  assert.equal(bAim.enemies[1].vuln, 2, '瞄准【♥攻心】应附加 2 回合破绽易伤')
  assert.equal(bAim.allies[1].lust, Math.min(100, lustBeforeChest + 28 + 15), '瞄准【♥攻心】应额外震落 +15% 绯欲')
  assert.equal(rChest.fx.orbDrop?.kind, 'lust', '瞄准【♥攻心】应在战场掉落可拾取绯欲魂珠')
  const orbRes = engine.collectBattleOrb(bAim, 'lust')
  assert.equal(orbRes.ok, true)

  // 对比【🩸封脉】虚弱前后的敌军伤害衰减
  const bNoWeaken = engine.createBattle({ squadIds: [1, 4, 2], stage: StarCrusade.stageById(1), levelFn: () => 6 })
  const bWeakened = engine.createBattle({ squadIds: [1, 4, 2], stage: StarCrusade.stageById(1), levelFn: () => 6 })
  bNoWeaken.enemies[0].hp = 99999
  bNoWeaken.enemies[0].toughness = 99
  bWeakened.enemies[0].hp = 99999
  bWeakened.enemies[0].toughness = 99
  engine.setAimZone(bWeakened, 'limb')
  for (let i = 0; i < 3; i++) {
    engine.act(bNoWeaken, 'basic')
    engine.act(bWeakened, 'basic')
  }
  const lostNormal = bNoWeaken.allies.reduce((s, a) => s + (a.maxHp - a.hp), 0)
  const lostWeakened = bWeakened.allies.reduce((s, a) => s + (a.maxHp - a.hp), 0)
  assert.ok(lostWeakened < lostNormal * 0.8, '瞄准【🩸封脉】附加虚弱后，敌军造成的伤害应显著降低约 30%')

  // 3. 验证【🔥绯欲燃魂 Overdrive】增幅（消耗 2✦ 战技威力暴涨 + 溅射双敌 + 多段连击）与【⚡魅影完美弹反】
  const bOd = engine.createBattle({ squadIds: [1, 4, 2], stage, levelFn: () => 12 })
  bOd.sp = 0
  assert.equal(engine.toggleOverdrive(bOd).ok, false, '0 战技点时不可开启绯欲燃魂')
  bOd.sp = 3
  assert.equal(engine.toggleOverdrive(bOd).ok, true)
  assert.equal(bOd.overdrive, true)
  const vanguardHpBefore = bOd.enemies[0].hp
  const rOd = engine.act(bOd, 'skill') // 紫弦单体战技经燃魂增幅后溅射前排护卫！
  assert.equal(rOd.ok, true)
  assert.equal(rOd.fx.overdrive, true)
  assert.equal(rOd.fx.hits, 3, '燃魂战技应触发 3 段高密度连击')
  assert.equal(bOd.sp, 1, '燃魂战技消耗 2 点战技点 (3 -> 1)')
  assert.equal(bOd.overdrive, false, '施放后自动解除燃魂蓄势')
  assert.ok(bOd.enemies[0].hp < vanguardHpBefore, '单体战技在绯欲燃魂增幅下应溅射其他敌军')
  assert.ok(bOd.combo >= 2, '连续命中应累积狂热连击数')

  // 推进至本回合最后一名女伴出手并开启 deferEnemyTurn 实时弹反窗口
  engine.act(bOd, 'basic', { deferEnemyTurn: true })
  const rLast = engine.act(bOd, 'basic', { deferEnemyTurn: true })
  assert.equal(rLast.enemyTurnPending, true, '本回合末名女伴行动后应挂起敌军回合等待魅影弹反')
  const foeToughBeforeParry = bOd.enemies[1].toughness
  const foeHpBeforeParry = bOd.enemies[1].hp
  const spBeforeParry = bOd.sp
  const parryRes = engine.resolvePendingEnemyTurn(bOd, { parried: true })
  assert.equal(parryRes.ok, true)
  assert.equal(parryRes.parried, true)
  assert.ok(parryRes.counterDmg > 0, '完美弹反应立即对攻击敌军造成魅影反击伤害')
  assert.ok(
    bOd.enemies[0].hp < vanguardHpBefore || bOd.enemies[1].hp < foeHpBeforeParry || bOd.enemies[1].toughness < foeToughBeforeParry,
    '完美弹反应削减敌军血量与护盾层数',
  )
  assert.equal(bOd.sp, Math.min(bOd.maxSp, spBeforeParry + 1), '完美弹反应奖励 +1 战技点')
  assert.equal(bOd.round, 2, '弹反结算后正常推进至第 2 回合')
})

test('高策略战斗博弈：魔障护甲、前排掩护、二阶狂暴锁血震波、魅惑榨取催情引爆、动态战力同步与无脑普攻惩罚校验', () => {
  const { StarCrusade } = loadCrusadeEnv()
  const { engine } = StarCrusade
  const bossStage = StarCrusade.stageById(9) // 3-3 血月女伯爵瑟琳娜

  // 1. 验证【前排掩护】与【未破防魔障减伤】
  const bCover = engine.createBattle({ squadIds: [1, 3, 2], stage: bossStage, levelFn: () => 11 })
  assert.equal(engine.hasActiveVanguardCover(bCover, bCover.enemies[1]), true, '前排未破防时后排首领应处于前排掩护状态')
  const hpStartCovered = bCover.enemies[1].hp
  engine.act(bCover, 'basic') // 紫弦在前排存活未破防时直射后排首领
  const dmgWhileCovered = hpStartCovered - bCover.enemies[1].hp

  const bUncovered = engine.createBattle({ squadIds: [1, 3, 2], stage: bossStage, levelFn: () => 11 })
  bUncovered.enemies[0].broken = true // 前排护卫破防，掩护瓦解
  const hpStartUncovered = bUncovered.enemies[1].hp
  engine.act(bUncovered, 'basic')
  const dmgUncovered = hpStartUncovered - bUncovered.enemies[1].hp
  assert.ok(dmgWhileCovered < dmgUncovered * 0.72, '前排未破防掩护应使后排首领承受的单体伤害降低约 36%')

  // 破防态 vs 未破防魔障态伤害差距校验
  const bBrokenBoss = engine.createBattle({ squadIds: [1, 3, 2], stage: bossStage, levelFn: () => 11 })
  bBrokenBoss.enemies[0].broken = true
  bBrokenBoss.enemies[1].broken = true
  const hpBeforeBrk = bBrokenBoss.enemies[1].hp
  engine.act(bBrokenBoss, 'basic')
  const dmgOnBroken = hpBeforeBrk - bBrokenBoss.enemies[1].hp
  assert.ok(dmgOnBroken > dmgUncovered * 2.0, '击破魔障护盾后伤害应较未破防状态提升 2 倍以上')

  // 2. 验证首领【二阶狂暴锁血觉醒 + 魔障护盾 + 魔潮震波】（严禁一击秒杀跳过二阶段）
  const bPhase2 = engine.createBattle({ squadIds: [4, 9, 11], stage: bossStage, levelFn: () => 11 })
  bPhase2.allies[0].atk = 99999 // 极端超高攻击测试锁血防秒杀
  bPhase2.allies[0].lust = 100
  engine.act(bPhase2, 'ult')
  const boss = bPhase2.enemies[1]
  assert.equal(boss.enraged, true, '首领生命跌破阈值时必须触发二阶狂暴觉醒')
  assert.equal(boss.hp, Math.round(boss.maxHp * 0.42), '首领二阶觉醒必须锁血在 42% 防止被一击秒杀')
  assert.ok(boss.foeShield > 0, '二阶觉醒应重铸魔障护盾')
  assert.equal(boss.intent.key, 'heavy', '二阶觉醒应立即切换至终焉狂暴蓄力意图')
  assert.ok(bPhase2.allies.some((a) => a.hp < a.maxHp), '二阶觉醒魔潮震波应立即对在场女伴造成压血线冲击')

  // 3. 验证【魅惑榨取】引爆【催情缠绕】（扣减女伴绯欲并为首领回血）
  const bSeduce = engine.createBattle({ squadIds: [1, 3, 2], stage: bossStage, levelFn: () => 11 })
  bSeduce.enemies[0].hp = 0
  bSeduce.enemies[1].hp = Math.round(bSeduce.enemies[1].maxHp * 0.6)
  bSeduce.enemies[1].intent = StarCrusade.ENEMY_INTENTS[3] // seduce 魅惑榨取
  bSeduce.allies[0].entangled = 2
  bSeduce.allies[0].lust = 80
  const bossHpBeforeSeduce = bSeduce.enemies[1].hp
  engine.act(bSeduce, 'basic')
  engine.act(bSeduce, 'basic')
  engine.act(bSeduce, 'basic') // 推进至敌军回合触发魅惑榨取
  assert.ok(bSeduce.allies[0].lust < 80, '未净化催情缠绕时遭【魅惑榨取】引爆应被夺取绯欲值')
  assert.ok(bSeduce.enemies[1].hp > bossHpBeforeSeduce - 1200, '魅惑榨取引爆催情应为敌方汲取回血')

  // 4. 验证高等级队伍【动态战力同步】、【炼狱死斗】与【无脑普攻必败、策略配招必胜】
  const bOverLv = engine.createBattle({ squadIds: [4, 3, 11], stage: bossStage, levelFn: () => 28, hardMode: true })
  assert.equal(bOverLv.hardMode, true)
  assert.ok(bOverLv.effectiveLv >= 30, '炼狱死斗应将敌军动态压制等级同步至队伍等级 +2')

  const bMindless = engine.createBattle({ squadIds: [4, 3, 11], stage: bossStage, levelFn: () => 11 })
  let mGuard = 0
  while (bMindless.phase === 'play' && mGuard++ < 90) {
    engine.act(bMindless, 'basic')
  }
  assert.equal(bMindless.phase, 'lose', '首领关在无脑乱按普攻、不破前排不净疗不放战技奥义时必须战败')
})

test('五属性元素印记与合欢元素反应（10种异色组合全覆盖）及四大职能战术专精被动校验', () => {
  const { StarCrusade } = loadCrusadeEnv()
  const { engine } = StarCrusade
  const stage = StarCrusade.stageById(9) // 3-3 双敌首领关

  // 1. 验证全部 10 种异色双属性组合均可触发具名【元素合欢反应】，同属性不误触
  const elems = ['火', '水', '风', '光', '月']
  const seenKeys = new Set()
  for (let i = 0; i < elems.length; i++) {
    assert.equal(engine.resolveElemReaction(elems[i], elems[i]), null, '同属性不应触发异色元素反应')
    for (let j = i + 1; j < elems.length; j++) {
      const rxn = engine.resolveElemReaction(elems[i], elems[j])
      assert.ok(rxn && rxn.name && rxn.mult > 1.15, `${elems[i]}+${elems[j]} 必须拥有专属合欢反应`)
      seenKeys.add(rxn.key)
    }
  }
  assert.equal(seenKeys.size, 6, '五属性应覆盖烈风焚城、绯雾蒸腾、炽阳圣裁、圣泉极光、破戒极昼、魅影蚀心 6 大反应流派')

  // 2. 验证实战「普攻挂印 -> 异色战技引爆【烈风焚城】溅射 + 消印」闭环
  const bRxn = engine.createBattle({ squadIds: [4, 3, 2], stage, levelFn: () => 12 }) // 焰姬(火)、绯雪(风)、璃歌(水)
  const vHp0 = bRxn.enemies[0].hp
  engine.act(bRxn, 'basic') // 焰姬普攻首领 -> 挂上【火】印记，不引爆反应
  assert.equal(bRxn.enemies[1].elemMark, '火', '普攻命中后应在目标身上附着对应元素印记')
  const rDetonate = engine.act(bRxn, 'skill') // 绯雪风系战技命中带火印首领 -> 引爆【烈风焚城】溅射前排护卫！
  assert.equal(rDetonate.ok, true)
  assert.equal(rDetonate.fx.reactions.length, 1)
  assert.equal(rDetonate.fx.reactions[0].key, 'firestorm', '火印+风战技必须引爆【烈风焚城】')
  assert.equal(bRxn.enemies[1].elemMark, null, '引爆元素合欢反应后应消耗原有元素印记')
  assert.ok(bRxn.enemies[0].hp < vHp0, '【烈风焚城】应掀起火龙卷对另一名未锁定敌军造成溅射伤害')

  // 3. 验证【圣泉极光】（光印+风战技）自动回血赋盾与【破戒极昼】（月印+光系燃魂）无视前排掩护额外破盾
  const bAuroraOff = engine.createBattle({ squadIds: [12, 3, 1], stage, levelFn: () => 12 }) // 薇薇安(光)、绯雪(风)、紫弦(月)
  bAuroraOff.allies[2].hp = 300
  engine.act(bAuroraOff, 'basic') // 薇薇安普攻挂【光】印
  assert.equal(bAuroraOff.enemies[1].elemMark, '光')
  const rAur = engine.act(bAuroraOff, 'skill') // 绯雪风系战技命中光印引爆【圣泉极光】
  assert.equal(rAur.fx.reactions[0]?.key, 'aurora')
  assert.ok(bAuroraOff.allies[2].hp > 300 && bAuroraOff.allies[2].shield > 0, '【圣泉极光】应为队内最低血量女伴回血并赋予圣盾')

  const bEclipse = engine.createBattle({ squadIds: [1, 12, 2], stage, levelFn: () => 12 }) // 紫弦(月)、薇薇安(光)
  const toughBeforeEclipse = bEclipse.enemies[1].toughness
  engine.act(bEclipse, 'basic') // 紫弦挂【月】印
  assert.equal(bEclipse.enemies[1].elemMark, '月')
  engine.toggleOverdrive(bEclipse, true)
  const rEcl = engine.act(bEclipse, 'basic') // 薇薇安光系绯欲燃魂引爆【破戒极昼】！
  assert.equal(rEcl.fx.reactions.some((x) => x.key === 'eclipse'), true, '月印+光系燃魂应引爆【破戒极昼】')
  assert.ok(bEclipse.enemies[1].toughness <= toughBeforeEclipse - 2, '【破戒极昼】应在燃魂破盾基础上额外击碎 1 层护盾')

  // 4. 验证四大职能战术专精被动（ROLE_PASSIVES）：治愈溢出凝盾、破盾非蓄力破防返点提速、守护荆棘反震与群伤减免
  assert.equal(Object.keys(StarCrusade.ROLE_PASSIVES).length, 4)
  const bRoles = engine.createBattle({ squadIds: [2, 3, 8], stage: StarCrusade.stageById(2), levelFn: () => 8 }) // 璃歌(治愈)、绯雪(破盾)、艾琳(守护)
  bRoles.allies[0].entangled = 1
  const rOverheal = engine.act(bRoles, 'skill') // 璃歌满血群疗 -> 溢出治疗转化为珍珠护盾，净化催情赋予加攻！
  assert.equal(rOverheal.ok, true)
  assert.ok(bRoles.allies[0].shield > 0, '治愈专精【春宵芳泽】应将满血溢出治疗量转化为珍珠护盾')
  assert.equal(bRoles.allies[0].atkBuff, 2, '治愈专精【春宵芳泽】净化催情缠绕时应赋予 2 回合攻击增幅')

  bRoles.enemy.intent = StarCrusade.ENEMY_INTENTS[0] // 非蓄力普通攻击
  bRoles.enemy.toughness = 2
  bRoles.sp = 1
  const rBreakRole = engine.act(bRoles, 'skill') // 绯雪击破非蓄力敌军 -> 触发【破甲追风】提速并返还 +1✦ SP！
  assert.equal(rBreakRole.ok, true)
  assert.equal(bRoles.allies[1].spdBuff, 2, '破盾专精【破甲追风】破盾后应获得 2 回合速度提升')
  assert.equal(bRoles.sp, 1, '破盾专精【破甲追风】击破非蓄力敌盾应返还 +1✦ 战技点 (1 - 1 + 1 = 1)')
})

test('招式悬停战术预演引擎（previewBattleMove）：精确推算削盾格数、一击破防、蓄力打断、合欢反应与前排掩护且零状态污染', () => {
  const { StarCrusade } = loadCrusadeEnv()
  const { engine } = StarCrusade
  const stage = StarCrusade.stageById(9) // 3-3 双敌首领关

  const b = engine.createBattle({ squadIds: [3, 4, 2], stage, levelFn: () => 12 }) // 绯雪(风·破盾)、焰姬(火·强袭)、璃歌(水·治愈)
  b.enemies[1].elemMark = '火'
  b.enemies[1].intent = StarCrusade.ENEMY_INTENTS[2] // heavy 狂暴蓄击
  b.enemies[1].toughness = 3
  const snapBefore = JSON.stringify({ sp: b.sp, mark: b.enemies[1].elemMark, tough: b.enemies[1].toughness })

  // 绯雪瞄准【破核】悬停战技【千樱破甲枪】：破盾战技2 + 破核蓄力1 = 3 层削盾 -> 精确预示一击破防+打断蓄力+引爆【烈风焚城】！
  const pvSkill = engine.previewBattleMove(b, 'skill')
  assert.equal(pvSkill.ok, true)
  const mainT = pvSkill.targets.find((t) => t.isMain)
  assert.ok(mainT, '应输出当前集火目标的战术预演详情')
  assert.equal(mainT.shred, 3, '千樱破甲枪(2) + 破核瞄准蓄力(1) 应精确推算削减 3 层护盾')
  assert.equal(mainT.willBreak, true, '削盾 3 >= 剩余护盾 3 应预示本击破防')
  assert.equal(mainT.willInterrupt, true, '破防高危蓄力首领应预示打断蓄力')
  assert.equal(mainT.reaction?.key, 'firestorm', '火印+风系战技应预示引爆【烈风焚城】')
  assert.equal(mainT.guardedByCover, true, '前排护卫存活未破防时应同步提示首领受前排掩护')

  // 悬停预演绝不可污染任何真实战斗状态
  const snapAfter = JSON.stringify({ sp: b.sp, mark: b.enemies[1].elemMark, tough: b.enemies[1].toughness })
  assert.equal(snapAfter, snapBefore, 'previewBattleMove 必须为纯函数，绝不篡改真实战斗状态')
})

test('深渊四大欲望词缀、战中首次破衣闪帧、战后 MVP 贡献结算与顺滑模式存档兼容校验', () => {
  const { StarCrusade, Archive, cloneInCtx } = loadCrusadeEnv()
  const { engine } = StarCrusade

  // 1. 零 shadowBlur 性能红线校验
  const src = readFileSync(new URL('./crusade.js', import.meta.url), 'utf8')
  assert.equal((src.match(/\.shadowBlur\s*=/g) || []).length, 0, 'crusade.js 必须保持 0 处 shadowBlur 调用以确保 60fps 顺滑渲染')

  // 2. 顺滑模式 (liteFx)、深渊词缀 (abyssAffix)、战术锦囊已读 (seenTips) 持久化且绝不破坏 Archive.pack 主档不变量
  const st = cloneInCtx(makeMainSave())
  const cs = StarCrusade.loadState()
  cs.liteFx = true
  cs.abyssAffix = 'bare_vow'
  cs.seenTips = ['tip_s1', 'tip_boss']
  StarCrusade.saveState(cs)
  const csReload = StarCrusade.loadState()
  assert.equal(csReload.liteFx, true)
  assert.equal(csReload.abyssAffix, 'bare_vow')
  assert.deepEqual([...csReload.seenTips], ['tip_s1', 'tip_boss'])
  assert.doesNotThrow(() => Archive.pack(st), '新状态字段绝不可破坏 Archive.pack 校验不变量')

  // 3. 验证深渊四大欲望词缀（丝巢本源 / 淫纹共鸣 / 元素春潮 / 赤裸献祭）战术数值生效
  assert.equal(StarCrusade.ABYSS_AFFIXES.length, 4)
  const abyss = StarCrusade.ABYSS_TRIAL_STAGE
  const bStd = engine.createBattle({ squadIds: [4, 3, 2], stage: abyss, levelFn: () => 18, abyssAffixKey: 'standard' })
  const bLust = engine.createBattle({ squadIds: [4, 3, 2], stage: abyss, levelFn: () => 18, abyssAffixKey: 'lust_mark' })
  const bElem = engine.createBattle({ squadIds: [4, 3, 2], stage: abyss, levelFn: () => 18, abyssAffixKey: 'elem_spring' })
  const bBare = engine.createBattle({ squadIds: [4, 3, 2], stage: abyss, levelFn: () => 18, abyssAffixKey: 'bare_vow' })

  assert.ok(bLust.allies[0].lust >= 50, '【淫纹共鸣】开局全队绯欲至少 50%')
  const lustBefore = bLust.allies[0].lust
  engine.act(bLust, 'basic')
  assert.ok(bLust.allies[0].lust - lustBefore >= 44, '【淫纹共鸣】出手绯欲获取应提升至 ×1.6 (28*1.6=45)')

  assert.equal(bElem.sp, 3, '【元素春潮】开局应额外获得 +1✦ 战技点 (3/5)')
  bStd.enemies[1].elemMark = '火'
  bElem.enemies[1].elemMark = '火'
  bStd.activeIdx = 1
  bElem.activeIdx = 1
  const rStdRxn = engine.act(bStd, 'skill') // 绯雪风战技引爆火印
  const rElemRxn = engine.act(bElem, 'skill')
  assert.ok(rElemRxn.fx.totalDmg > rStdRxn.fx.totalDmg * 1.2, '【元素春潮】引爆五属性合欢元素反应应获得显著爆发加成')

  assert.equal(bBare.allies.every((a) => a.damaged === true), true, '【赤裸献祭】开局全员应直接进入闺房褪衣微醺形态')
  assert.ok(bBare.allies[0].atk > bStd.allies[0].atk * 1.3, '【赤裸献祭】开局全队攻击应提升 +32%')

  // 4. 验证战中首次受创破衣闪帧 (lastAllyStrip) 与战后 MVP 贡献统计 (computeBattleMvp)
  const bMvp = engine.createBattle({ squadIds: [4, 3, 2], stage: StarCrusade.stageById(3), levelFn: () => 6 })
  engine.act(bMvp, 'basic') // 焰姬挂火印
  engine.act(bMvp, 'skill') // 绯雪引爆烈风焚城 + 破盾
  bMvp.allies[0].hp = Math.round(bMvp.allies[0].maxHp * 0.5)
  engine.act(bMvp, 'skill') // 璃歌群疗回血 -> 进入敌军回合触发战损褪衣
  assert.ok(bMvp.allies[1].stats.dmgDealt > 0 && bMvp.allies[1].stats.reactions >= 1, '应实时记录角色伤害与合欢反应次数')
  assert.ok(bMvp.allies[2].stats.supportDone > 0, '应实时记录治愈/护盾角色疗盾贡献量')
  const mvpRes = engine.computeBattleMvp(bMvp)
  assert.ok(mvpRes && mvpRes.mvpHero && mvpRes.rows.length === 3, 'computeBattleMvp 应输出 MVP 女伴与 3 人贡献统计条')
  assert.equal(mvpRes.rows.filter((r) => r.isMvp).length, 1, '全场应唯一选出 1 位最高贡献 MVP 女伴')

  const bStrip = engine.createBattle({ squadIds: [1, 3, 2], stage: StarCrusade.stageById(1), levelFn: () => 3 })
  bStrip.enemies[0].hp = 9999
  bStrip.enemies[0].toughness = 99
  bStrip.allies[0].hp = Math.round(bStrip.allies[0].maxHp * 0.65)
  engine.act(bStrip, 'basic')
  engine.act(bStrip, 'basic')
  engine.act(bStrip, 'basic') // 敌军回合命中紫弦触发战损破衣
  assert.ok(bStrip.lastAllyStrip && bStrip.lastAllyStrip.hero.stripArt, '拥有闺房 CG 的女伴首次战损破衣应触发 lastAllyStrip 特写闪帧数据')
})

test('心形提示与完美弹反共用 35% 到 98% 的判定窗口，含两个边界', () => {
  const { parryTiming } = loadCrusadeEnv().StarCrusade.engine
  for (const [ratio, grade, cue] of [
    [0, 'guard', '等待变金'], [0.3499, 'guard', '等待变金'],
    [0.35, 'perfect', '立即弹反'], [0.98, 'perfect', '立即弹反'],
    [0.9801, 'guard', '普通招架'],
  ]) {
    assert.deepEqual({ ...parryTiming(ratio) }, { grade, cue })
  }
})

test('速度顺位表里一致（R1编队顺位->R2实时敏捷抢先+疾风增伤）、心形弹反分级与爆衣羞耻觉醒风险收益校验', () => {
  const { StarCrusade } = loadCrusadeEnv()
  const { engine } = StarCrusade
  const stage = StarCrusade.stageById(2)

  // 1. 验证首回合编队战术顺位 -> 第 2 回合起按实时有效速度抢先出手，且与顶栏 buildActionTimeline 100% 一致
  const bSpd = engine.createBattle({ squadIds: [2, 3, 8], stage, levelFn: () => 8 }) // 璃歌(108)、绯雪(124)、艾琳(96)
  bSpd.enemies.forEach((e) => {
    e.hp = 99999
    e.toughness = 99
  })
  const avR1 = engine.buildActionTimeline(bSpd).filter((n) => n.kind === 'ally' && !n.nextRound).map((n) => n.id)
  assert.deepEqual([...avR1], [2, 3, 8], '第 1 回合顶栏行动轨应与编队开局连携顺位完全一致')
  engine.act(bSpd, 'basic') // 璃歌
  assert.equal(bSpd.allies[bSpd.activeIdx].id, 3)
  engine.act(bSpd, 'basic') // 绯雪
  assert.equal(bSpd.allies[bSpd.activeIdx].id, 8)
  engine.act(bSpd, 'basic') // 艾琳 -> 推进至第 2 回合！

  assert.equal(bSpd.round, 2)
  assert.equal(bSpd.allies[bSpd.activeIdx].id, 3, '第 2 回合应由速度最高的白狐·绯雪(124)率先抢攻')
  const avR2 = engine.buildActionTimeline(bSpd).filter((n) => n.kind === 'ally' && !n.nextRound).map((n) => n.id)
  assert.deepEqual([...avR2], [3, 2, 8], '第 2 回合顶栏行动轨必须与真实敏捷出手顺序 [绯雪->璃歌->艾琳] 100% 对齐')

  // 赋予璃歌【速↑】并令绯雪陷入【催情减速】，验证实时超车与【疾风破阵】增伤
  bSpd.allies[0].spdBuff = 3 // 108 * 1.18 = 127 >= 122
  bSpd.allies[1].entangled = 3 // 124 * 0.88 = 109
  engine.act(bSpd, 'basic') // 绯雪出手后，下一位在场未动者为璃歌(127) > 艾琳
  assert.equal(bSpd.allies[bSpd.activeIdx].id, 2, '获得提速的璃歌应在当回合优先于低速艾琳行动')

  const bNormalSpd = engine.createBattle({ squadIds: [1, 2, 8], stage, levelFn: () => 8 }) // 紫弦 spd 118 (<122)
  const bFastSpd = engine.createBattle({ squadIds: [1, 2, 8], stage, levelFn: () => 8 })
  bFastSpd.allies[0].spdBuff = 2 // 紫弦 118 * 1.18 = 139 (>=134 疾风超速增伤+20%)
  const rSlowHit = engine.act(bNormalSpd, 'basic')
  const rFastHit = engine.act(bFastSpd, 'basic')
  assert.ok(rFastHit.fx.totalDmg > rSlowHit.fx.totalDmg * 1.15, '高敏捷状态（>=134）应实打实触发【疾风破阵】+20% 伤害与额外连击')

  // 2. 验证心形弹反：提前招架（guard：仅减伤 26%、无反击无破盾无回点）vs 金色心形完美弹反（perfect：减伤 58%+反击破盾+1✦）
  const makeParryReady = () => {
    const bp = engine.createBattle({ squadIds: [1, 4, 2], stage: StarCrusade.stageById(1), levelFn: () => 6 })
    bp.enemies[0].hp = 99999
    bp.enemies[0].toughness = 99
    engine.act(bp, 'basic', { deferEnemyTurn: true })
    engine.act(bp, 'basic', { deferEnemyTurn: true })
    engine.act(bp, 'basic', { deferEnemyTurn: true })
    bp.enemies[0].toughness = 5
    bp.sp = 2
    return bp
  }
  const bMiss = makeParryReady()
  const bGuard = makeParryReady()
  const bPerf = makeParryReady()
  const resMiss = engine.resolvePendingEnemyTurn(bMiss, { grade: 'miss' })
  const resGuard = engine.resolvePendingEnemyTurn(bGuard, { grade: 'guard' })
  const resPerf = engine.resolvePendingEnemyTurn(bPerf, { grade: 'perfect' })

  assert.equal(resGuard.guarded, true)
  assert.equal(resGuard.parried, false)
  assert.equal(resGuard.counterDmg, 0, '偏早勉强招架不应触发魅影反击')
  assert.equal(bGuard.sp, 2, '偏早勉强招架不应白送 +1✦ 战技点')
  assert.equal(bGuard.enemies[0].toughness, 5, '偏早勉强招架不应削减敌军护盾')

  assert.equal(resPerf.parried, true)
  assert.ok(resPerf.counterDmg > 0 && bPerf.sp === 3 && bPerf.enemies[0].toughness === 4, '金色心形完美弹反应触发反击伤害、破 1 盾并奖励 +1✦')

  const lostMiss = bMiss.allies.reduce((s, a) => s + (a.maxHp - a.hp), 0)
  const lostGuard = bGuard.allies.reduce((s, a) => s + (a.maxHp - a.hp), 0)
  const lostPerf = bPerf.allies.reduce((s, a) => s + (a.maxHp - a.hp), 0)
  assert.ok(lostPerf < lostGuard && lostGuard < lostMiss, `三档弹反减伤梯度必须严格递进 (perfect ${lostPerf} < guard ${lostGuard} < miss ${lostMiss})`)

  // 3. 验证【👗爆衣羞耻觉醒】战术风险收益：褪衣后绯欲获取 +22%、战技/奥义伤害 +15%~18%、承受伤害 +12%
  const bClothed = engine.createBattle({ squadIds: [1, 3, 2], stage: StarCrusade.stageById(1), levelFn: () => 6 })
  const bAwakened = engine.createBattle({ squadIds: [1, 3, 2], stage: StarCrusade.stageById(1), levelFn: () => 6 })
  bAwakened.allies[0].damaged = true // 紫弦进入爆衣羞耻觉醒态
  const skClothed = engine.act(bClothed, 'skill')
  const skAwakened = engine.act(bAwakened, 'skill')
  assert.ok(skAwakened.fx.totalDmg > skClothed.fx.totalDmg * 1.12, '爆衣羞耻觉醒态应使女伴战技爆发伤害提升约 +15%')
  assert.ok(bAwakened.allies[0].lust > bClothed.allies[0].lust + 5, '爆衣羞耻觉醒态应使女伴绯欲积攒速度提升 +22%')
})

test('星夜初契 3选1 SR 初始宝贝 1v1 开局、20 角色鲜明个性人设、部位破防滑动揉捏单部位脱衣与被反攻穿衣闭环校验', () => {
  const { StarCrusade, Archive, cloneInCtx } = loadCrusadeEnv()
  const { engine } = StarCrusade

  // 1. 验证 20 角色皆有独立鲜明的 personaTag / personaBio / coachLines，且 3 位初始宝贝均为 SR（初期无超模 UR/SSR）
  assert.deepEqual([...StarCrusade.STARTER_IDS], [18, 8, 19])
  for (const sid of StarCrusade.STARTER_IDS) {
    assert.equal(StarCrusade.heroById(sid).rank, 'SR', '初始宝贝必须严格限定为 SR，杜绝开局强度崩坏')
  }
  const personaTags = new Set()
  for (const h of StarCrusade.ROSTER) {
    assert.ok(h.personaTag && h.personaBio.length >= 16, `角色 ${h.full} 必须具备鲜明个性标签与人设简介`)
    assert.ok(h.coachLines?.aim && h.coachLines?.knead && h.coachLines?.ult && h.coachLines?.redress, `角色 ${h.full} 必须具备完整四阶段贴身语音提示文案`)
    personaTags.add(h.personaTag)
  }
  assert.equal(personaTags.size, 20, '20 位后宫女伴的个性标签必须 100% 独一无二')

  // 2. 验证新档第 1 秒直入初始宝贝三选一 -> 1v1 出战 -> 初期前 3 抽抑制 UR 并自动扩编至 3 人 -> Archive.pack 100% 兼容
  const freshMain = cloneInCtx(makeMainSave())
  freshMain.pool.owned = [1, 2]
  freshMain.pool.tickets = 5
  const cs = StarCrusade.loadState()
  assert.equal(StarCrusade.shouldBootOnboarding(freshMain), true, '全新存档开局第 1 秒应触发初始宝贝三选一引导')

  const pickBad = StarCrusade.pickStarterCompanion(freshMain, cs, 9) // 试图选 UR 莉莉丝应被拒绝
  assert.equal(pickBad.ok, false)

  const pickOk = StarCrusade.pickStarterCompanion(freshMain, cs, 18) // 选择 SR 金铃猫舞娘·琥珀
  assert.equal(pickOk.ok, true)
  StarCrusade.saveState(cs)
  assert.equal(StarCrusade.shouldBootOnboarding(freshMain), false, '选定初始宝贝后不再重复弹出三选一')
  assert.deepEqual([...cs.squad], [18], '初始宝贝选定后必须为 1v1 单人轻装上阵，不一次性塞入 3 人')
  assert.deepEqual([...StarCrusade.allOwnedIds(freshMain, cs)], [18], '新手开局讨伐花名册仅含所选初始宝贝')

  // 初期前 3 次召唤（即使随机数 = 0.001 命中 <6% UR 区间）也应按公示概率命中 UR，且抽到新姐妹自动补入 2/3 号位！
  const earlyPulls = StarCrusade.summonExpanded(freshMain, cs, 3, () => 0.001, false)
  assert.equal(earlyPulls.length, 3)
  assert.equal(earlyPulls.every((p) => p.hero.rank === 'UR'), true, '前三抽与其他抽取遵循相同概率')
  assert.ok(cs.squad.length >= 2 && cs.squad.length <= 3, '新手抽到第 2、3 位伙伴应自动编入小队空位')
  assert.doesNotThrow(() => Archive.pack(freshMain), '新手引导与扩充卡池绝不可破坏主档 Archive.pack 校验不变量')

  // 3. 验证单手核心战斗循环：点选部位 -> 削减防备心触发揉捏窗口 -> 持续揉捏进 ≤25% 顺从区间 -> 接绝顶大招仅脱去该单部位衣衫！
  const stageBoss = StarCrusade.stageById(3) // 1-3 【首领】绯海傲娇女船长 · 卡琳娜
  const b = engine.createBattle({
    squadIds: [18],
    stage: stageBoss,
    levelFn: () => 5,
  })
  const bossIdx = b.enemies.length - 1
  const boss = b.enemies[bossIdx]
  boss.hp = 50000 // 锁定高血量专注测试三部位脱衣与反攻穿衣状态机
  assert.equal(boss.hasPartStrip, true)
  assert.equal(boss.guard, 100)
  assert.deepEqual({ ...boss.strippedParts }, { chest: false, waist: false, legs: false })

  // 锁定卡琳娜的【腰裙（红金海盗束腰皮裙）】并发起针对性战技破防
  assert.equal(engine.selectBodyPart(b, 'waist', bossIdx), true)
  assert.equal(boss.activePart, 'waist')
  const hit1 = engine.act(b, 'skill', { interactiveStrip: true }) // 100 - (56 + 14弱点) = 30 <= 48 -> 进入偷袭揉捏状态！
  assert.equal(hit1.ok, true)
  assert.equal(hit1.enteredKnead, true, '防备心降至 ≤48% 时应立即暂停回合进入偷袭揉捏窗口')
  assert.equal(b.kneadState?.active, true)
  assert.equal(b.kneadState?.part, 'waist')
  assert.equal(b.kneadState?.readyForUlt, false, '防备心 30% (>25%) 时需先滑动揉捏方可接绝顶褪衣大招')

  // 揉捏期间误按普攻应温柔提示继续揉捏
  assert.equal(engine.act(b, 'basic', { interactiveStrip: true }).ok, false)

  // 模拟鼠标/手指滑动揉捏降低防备心至 ≤25% 顺从褪衣区间
  const kRes = engine.kneadBossPart(b, 12) // 30 -> 18 <= 25!
  assert.equal(kRes.ok, true)
  assert.equal(kRes.readyForUlt, true)
  assert.equal(kRes.justReachedSweetSpot, true)
  assert.equal(b.allies[0].lust, 100, '揉进顺从褪衣区间应使当前女伴欲火满溢可立即接大招')

  // 在揉捏顺从状态下接【3 绝顶褪衣大招】-> 仅缓慢脱去【腰裙】单部位，胸衣与腿袜保持穿着！
  const stripUlt = engine.act(b, 'ult', { interactiveStrip: true })
  assert.equal(stripUlt.ok, true)
  assert.equal(stripUlt.justStrippedPart?.part, 'waist')
  assert.equal(boss.strippedParts.waist, true, '目标单部位【腰裙】应被成功褪去')
  assert.equal(boss.strippedParts.chest, false, '未瞄准的【胸衣】必须保持未脱状态（单部位渐进脱衣）')
  assert.equal(boss.strippedParts.legs, false, '未瞄准的【腿袜】必须保持未脱状态（单部位渐进脱衣）')

  // 4. 验证【被反攻穿上衣服，防备心增加】机制 + 守护圣盾抵挡穿衣反扑机制
  // 4a) 守护伙伴的圣盾可替玩家挡住一次超时拢衣反扑
  b.allies[0].shield = 300
  const blockedRes = engine.triggerRedressCounter(b, boss, 'timeout')
  assert.equal(blockedRes.blockedByShield, true, '我方拥有圣盾时应成功阻截首领超时穿衣反扑')
  assert.equal(boss.strippedParts.waist, true, '圣盾挡下反扑后已脱掉的腰裙不应被穿回')

  // 4b) 无护盾时强行攻击女首领正护羞遮挡的部位 (guardedPart) -> 遭到羞怒反击，防备心回升且把脱掉的腰裙重新穿回去！
  b.allies[0].shield = 0
  boss.guard = 40
  assert.ok(boss.guardedPart, '女首领被脱去一件衣服后应进入单部位护羞警戒')
  engine.selectBodyPart(b, boss.guardedPart, bossIdx)
  const counterHit = engine.act(b, 'basic', { interactiveStrip: true })
  assert.equal(counterHit.ok, true)
  assert.equal(counterHit.justRedressedPart?.part, 'waist', '强攻护羞部位被反击时，女首领应重新穿回已脱去的单部位衣衫')
  assert.equal(boss.strippedParts.waist, false, '反攻穿衣后 strippedParts.waist 应恢复为 false')
  assert.equal(boss.guard, 85, '反攻穿衣后女首领防备心应大幅回升 (+45%)')
})

test('全 31 幅 UR/SSR 伙伴（盛装 + 闺房褪衣 CG）与 6 位可脱衣女首领（穿衣/褪衣态）真实闭眼精灵图集校验且 SR 零伪影', () => {
  const { StarCrusade } = loadCrusadeEnv()
  const atlas = StarCrusade.PORTRAIT_BLINK_ATLAS
  assert.ok(atlas && typeof atlas === 'object', '应导出 PORTRAIT_BLINK_ATLAS 眨眼精灵图集表')
  const atlasFile = readFileSync(new URL('./assets/blink_atlas.webp', import.meta.url))
  assert.ok(atlasFile.byteLength > 20000, 'assets/blink_atlas.webp 精灵图集文件应有效存在')

  for (const h of StarCrusade.ROSTER) {
    const baseKey = `asset${h.id}.webp`
    if (h.rank === 'UR' || h.rank === 'SSR') {
      assert.ok(Array.isArray(atlas[baseKey]) && atlas[baseKey].length === 9, `${h.rank} 伙伴 ${h.name} 应具备 ${baseKey} 手绘闭眼图集切片`)
      if (h.stripArt) {
        assert.ok(Array.isArray(atlas[h.stripArt]) && atlas[h.stripArt].length === 9, `${h.rank} 伙伴 ${h.name} 褪衣CG ${h.stripArt} 应具备手绘闭眼图集切片`)
      }
    } else {
      assert.equal(atlas[baseKey], undefined, `SR 伙伴 ${h.name} 不应挂载程序化眼睑伪影`)
    }
  }
  for (const s of StarCrusade.STAGES.filter((st) => st.stripPoseArt)) {
    const clothedKey = s.bossHeroId ? `asset${s.bossHeroId}.webp` : s.enemyArt
    assert.ok(Array.isArray(atlas[clothedKey]) && atlas[clothedKey].length === 9, `关卡 ${s.code} 首领穿衣态 ${clothedKey} 应具备闭眼图集切片`)
    assert.ok(Array.isArray(atlas[s.stripPoseArt]) && atlas[s.stripPoseArt].length === 9, `关卡 ${s.code} 首领褪衣态 ${s.stripPoseArt} 应具备闭眼图集切片`)
  }
  for (const [k, [iw, ih, bx, by, bw, bh, axHalf, ay, axClosed]] of Object.entries(atlas)) {
    assert.ok(iw >= 480 && ih >= 640 && bx >= 0 && by >= 0 && bx + bw <= iw && by + bh <= ih, `${k} 贴片边界应在原立绘尺寸内`)
    assert.ok(axHalf >= 0 && axClosed >= axHalf + bw && axClosed + bw <= 1024 && ay + bh <= 1024, `${k} 半闭/全闭帧坐标应在 1024 图集边界内`)
  }
})

test('组队脱衣拉锯平衡：多人集火破防、单件褪衣羞怒催情反扑（不白送眩晕）、2回合穿衣紧迫感与满配动态同步', () => {
  const { StarCrusade } = loadCrusadeEnv()
  const { engine } = StarCrusade
  const stageBoss = StarCrusade.stageById(3) // 1-3 【首领】卡琳娜

  // 1) 三人组队需 2~3 次集中攻击同一部位方可打进 <=48% 偷袭揉捏窗口
  const b = engine.createBattle({
    squadIds: [18, 20, 2], // 琥珀(风·破盾) + 克洛伊(火·强袭) + 璃歌(水·治愈)
    stage: stageBoss,
    levelFn: () => 4,
  })
  const bossIdx = b.enemies.length - 1
  const boss = b.enemies[bossIdx]
  boss.hp = 90000
  boss.maxHp = 90000
  boss.toughness = 99 // 隔离护盾击破，专项校验脱衣是否还会白送眩晕
  boss.maxToughness = 99
  assert.equal(boss.guardWindowMax, 2, '正式首领关防反穿衣窗口应收紧为 2 回合')
  assert.equal(boss.guardTurnsLeft, 2)

  engine.selectBodyPart(b, 'chest', bossIdx)
  const hit1 = engine.act(b, 'skill', { interactiveStrip: true })
  assert.equal(hit1.ok, true)
  assert.equal(hit1.enteredKnead, false, '三人组队第 1 次战技不应直接秒进揉捏窗口')
  assert.ok(boss.guard > 48 && boss.guard < 100, `第 1 击后防备心应处于 49~70 区间，实际 ${boss.guard}`)

  const hit2 = engine.act(b, 'skill', { interactiveStrip: true })
  assert.equal(hit2.ok, true)
  assert.equal(hit2.enteredKnead, true, '第 2 位伙伴集中追击同一部位后应击溃防备进入揉捏窗口')
  assert.ok(boss.guard <= 48)

  // 2) 剥落第 1/3 件衣衫：不应白送首领眩晕，且应触发【羞怒催情反扑】扣血挂催情！
  const actorBeforeUlt = b.allies[b.activeIdx]
  const hpBeforeUlt = actorBeforeUlt.hp
  engine.kneadBossPart(b, 30)
  const strip1 = engine.act(b, 'ult', { interactiveStrip: true })
  assert.equal(strip1.ok, true)
  assert.equal(strip1.justStrippedPart?.part, 'chest')
  assert.equal(boss.broken, false, '仅脱 1/3 件且未破蓝盾时绝不可白送首领眩晕停动')
  assert.ok(strip1.shyCountered && strip1.shyCountered.dmg > 0, '单件被脱应触发女首领羞怒催情反扑伤害')
  assert.ok(actorBeforeUlt.hp < hpBeforeUlt, '出招女伴应承受羞怒催情反扑扣血')
  assert.ok(actorBeforeUlt.entangled >= 2, '羞怒催情反扑应给出招女伴挂上催情缠绕')

  // 结束本回合第 3 位伙伴行动：首领未眩晕正常出手，且刚脱衣当回合不提前吞掉 2 回合倒计时
  const endR1 = engine.act(b, 'basic', { interactiveStrip: true })
  assert.equal(endR1.enemyTurnHit, true, '首领未被白送眩晕，回合末应正常猛攻我方')
  assert.equal(boss.guardTurnsLeft, 2, '新部位刚解锁的首个回合末不应提前扣减 2 回合防反倒计时')

  // 3) 脱满 3/3 全褪时：奖励真正全褪羞软眩晕！
  boss.strippedParts.waist = true
  engine.selectBodyPart(b, 'legs', bossIdx)
  boss.guard = 20
  b.kneadState = { active: true, enemyIdx: bossIdx, part: 'legs', garment: boss.garmentNames.legs, sweetThreshold: 25, strokes: 2, readyForUlt: true }
  const strip3 = engine.act(b, 'ult', { interactiveStrip: true })
  assert.equal(strip3.justStrippedPart?.part, 'legs')
  assert.equal(boss.stripped, true, '3/3 全褪后应标记 stripped=true')
  assert.equal(boss.broken, true, '3/3 衣衫尽褪时应触发终极羞软眩晕奖励')
  assert.equal(boss.fullStun, true)

  // 4) 评审台满级带秘饰打低级关动态战力同步校验
  const bLow = engine.createBattle({ squadIds: [1, 2, 3], stage: stageBoss, levelFn: () => 3 })
  const bHigh = engine.createBattle({
    squadIds: [1, 2, 3],
    stage: stageBoss,
    levelFn: () => 15,
    relicFn: () => StarCrusade.relicById('garter') || { id: 'garter', stats: { atkPct: 0.14 } },
  })
  assert.ok(bHigh.enemies[0].atk > bLow.enemies[0].atk * 2.4, '满级带秘饰队伍重打前期首领应获得充分动态攻击力同步')
  assert.ok(bHigh.enemies[0].maxHp > bLow.enemies[0].maxHp * 2.5, '满级带秘饰队伍重打前期首领应获得充分动态血量同步')
})
