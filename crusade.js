// 绯色后宫 · 星夜契约 —— 原型主线：三人小队多目标回合制打怪升级、团长调情秘术、破盾双飞追击、战前/战后女皇臣服剧情、十连召唤仪式与全屏闺房直触
;(() => {
  'use strict'

  const CRUSADE_KEY = 'starnight.scarlet.crusade.v1'

  const ELEM_META = {
    月: { color: '#c99eff', icon: '🌙', bg: '#4b2570' },
    水: { color: '#7ce8ff', icon: '💧', bg: '#1b4d6e' },
    风: { color: '#8ef5c8', icon: '🍃', bg: '#1c5948' },
    火: { color: '#ff8e7a', icon: '🔥', bg: '#6e202b' },
    光: { color: '#ffe38e', icon: '✦', bg: '#6b4f1d' },
  }

  // 丝绒鎏金定制矢量 SVG 图标集（统一替代廉价系统彩色 Emoji，对齐大厅奢华金线金属质感）
  const CR_SVG_PATHS = {
    swords: '<path d="M5 19L19 5M19 5H14M19 5V10M19 19L5 5M5 5H10M5 5V10" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 9.5L14.5 12L12 14.5L9.5 12Z" fill="currentColor"/>',
    crown: '<path d="M3.5 17.5L5.5 7.5L9.8 11.5L12 5.5L14.2 11.5L18.5 7.5L20.5 17.5Z" fill="currentColor" fill-opacity=".28" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/><path d="M4.5 19.5H19.5" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>',
    sparkle: '<path d="M12 2.5C12.9 8.2 15.8 11.1 21.5 12C15.8 12.9 12.9 15.8 12 21.5C11.1 15.8 8.2 12.9 2.5 12C8.2 11.1 11.1 8.2 12 2.5Z" fill="currentColor"/>',
    heart: '<path d="M12 20.2C5.2 15.4 3 11.4 3 8.2C3 5.4 5.2 3.5 7.8 3.5C9.6 3.5 11.1 4.5 12 6C12.9 4.5 14.4 3.5 16.2 3.5C18.8 3.5 21 5.4 21 8.2C21 11.4 18.8 15.4 12 20.2Z" fill="currentColor" fill-opacity=".35" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/>',
    cinema: '<rect x="3" y="5" width="18" height="14" rx="2.5" stroke="currentColor" stroke-width="1.75"/><path d="M10 9L15.5 12L10 15Z" fill="currentColor"/><path d="M3.5 8.5H20.5M3.5 15.5H20.5" stroke="currentColor" stroke-width="1.2" opacity=".65"/>',
    flame: '<path d="M12.5 2.5C13.8 7.2 19 9.2 19 14.5A7 7 0 0 1 5 14.5C5 10.6 7.8 8.6 8.8 5.8C8.9 7.9 10.9 8.6 12.5 2.5Z" fill="currentColor" fill-opacity=".3" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/><path d="M12 12C10.8 13.8 9.8 14.6 9.8 16.3A2.3 2.3 0 0 0 14.4 16.3C14.4 14.6 13.3 13.8 12 12Z" fill="currentColor"/>',
    bolt: '<path d="M13.5 2.5L5.5 13H11.5L10.2 21.5L18.5 10.8H12.5Z" fill="currentColor" fill-opacity=".32" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/>',
    droplet: '<path d="M12 3C12 3 5.5 10.2 5.5 14.8A6.5 6.5 0 0 0 18.5 14.8C18.5 10.2 12 3 12 3Z" fill="currentColor" fill-opacity=".32" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/>',
    shield: '<path d="M12 2.8L19.5 5.8V11.8C19.5 16.6 16.3 19.9 12 21.4C7.7 19.9 4.5 16.6 4.5 11.8V5.8Z" fill="currentColor" fill-opacity=".28" stroke="currentColor" stroke-width="1.75" stroke-linejoin="round"/>',
    target: '<circle cx="12" cy="12" r="7.5" stroke="currentColor" stroke-width="1.75"/><circle cx="12" cy="12" r="2.8" fill="currentColor"/><path d="M12 2V5M12 19V22M2 12H5M19 12H22" stroke="currentColor" stroke-width="1.75" stroke-linecap="round"/>',
    fast: '<path d="M4.5 6.5L12 12L4.5 17.5V6.5ZM12.5 6.5L20 12L12.5 17.5V6.5Z" fill="currentColor"/>',
    retreat: '<path d="M9 18L3.5 12L9 6M4 12H16.5A4 4 0 0 1 20.5 16V18" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"/>',
    voice: '<path d="M4.5 9.5H8L13 5V19L8 14.5H4.5Z" fill="currentColor" fill-opacity=".32" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M16.2 8.8A4.8 4.8 0 0 1 16.2 15.2M18.8 6.4A8 8 0 0 1 18.8 17.6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    expand: '<path d="M4 9V4H9M15 4H20V9M20 15V20H15M9 20H4V15" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>',
    ring: '<circle cx="12" cy="14" r="6.2" stroke="currentColor" stroke-width="1.75"/><path d="M9.2 7.8L12 3.5L14.8 7.8Z" fill="currentColor"/>',
    moon: '<path d="M15.5 3.8A8.2 8.2 0 1 0 20.2 16.4A6.8 6.8 0 0 1 15.5 3.8Z" fill="currentColor"/>',
  }
  function crSvg(name, size = 14) {
    const body = CR_SVG_PATHS[name] || CR_SVG_PATHS.sparkle
    return `<svg class="cr-ico" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" aria-hidden="true">${body}</svg>`
  }
  function crElemSvg(elem, size = 13) {
    const map = { 月: 'moon', 水: 'droplet', 风: 'bolt', 火: 'flame', 光: 'sparkle' }
    return crSvg(map[elem] || 'sparkle', size)
  }

  // 对应 weapon.js 8 套 60fps Canvas 矢量刀光与粒子爆发特效色系
  const FX_BY_ID = {
    1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 6, 7: 7, 8: 8,
    9: 6, 10: 5, 11: 8, 12: 8, 13: 5, 14: 2, 15: 6, 16: 7,
    17: 1, 18: 3, 19: 2, 20: 4,
  }

  // 四大真人女性声优娇喘声线：1=御姐女王媚音、2=圣女湿润吐息、3=妖姬挑逗媚笑、4=兽耳甜腻娇啼
  const VOICE_META = {
    1: { label: '御姐女王媚喘', tag: '低沉磁欲' },
    2: { label: '圣女湿润吐息', tag: '贴耳微喘' },
    3: { label: '妖姬挑逗媚笑', tag: '勾魂媚音' },
    4: { label: '兽耳甜腻娇啼', tag: '酥麻高潮' },
  }

  const VOICE_BY_ID = {
    1: 3, 2: 2, 3: 4, 4: 1, 5: 1,
    6: 3, 7: 3, 8: 2, 9: 1, 10: 1,
    11: 2, 12: 2, 13: 3, 14: 2, 15: 1,
    16: 1, 17: 3, 18: 4, 19: 2, 20: 3,
  }

  const EROTIC_SFX_FILES = [
    'erotic_basic_1.mp3', 'erotic_basic_1b.mp3', 'erotic_skill_1.mp3', 'erotic_ult_1.mp3',
    'erotic_basic_2.mp3', 'erotic_basic_2b.mp3', 'erotic_skill_2.mp3', 'erotic_ult_2.mp3',
    'erotic_basic_3.mp3', 'erotic_basic_3b.mp3', 'erotic_skill_3.mp3', 'erotic_ult_3.mp3',
    'erotic_basic_4.mp3', 'erotic_basic_4b.mp3', 'erotic_skill_4.mp3', 'erotic_ult_4.mp3',
    'erotic_caress.mp3', 'erotic_kiss.mp3', 'erotic_lick.mp3',
    'erotic_hit.mp3', 'erotic_strip_gasp.mp3', 'erotic_climax.mp3',
  ]

  // 全部 12 套第二形态私密闺房蕾丝 CG 清单（4 UR + 8 SSR 全员 100% 覆盖！）
  const ALL_BOUDOIR_ARTS = [
    'boudoir1.webp', 'boudoir2.webp', 'boudoir3.webp', 'boudoir4.webp',
    'boudoir9.webp', 'boudoir10.webp', 'boudoir11.webp',
    'boudoir12.webp', 'boudoir13.webp', 'boudoir14.webp', 'boudoir15.webp', 'boudoir16.webp',
  ]

  // 8 件情趣信物 / 闺房秘饰装备（随关卡进度或亲密好感解锁，赋予初始绯欲、额外破盾、弱点暴伤、嗜血汲取等策略词条）
  const CRUSADE_RELICS = [
    {
      id: 'garter_lace',
      icon: '🎀',
      name: '绯红蕾丝腿环',
      defaultUnlocked: true,
      power: 165,
      preferRoles: ['强袭', '破盾'],
      short: '初始绯欲+25% · 攻击+10%',
      desc: '紧贴白皙大腿根的绯红蕾丝腿环，开局初始绯欲 +25%，攻击力提升 10%。',
      unlockHint: '初始闺房秘饰',
      stats: { atkPct: 0.10, startLust: 25 },
    },
    {
      id: 'velvet_choker',
      icon: '💋',
      name: '红酒丝绒颈链',
      defaultUnlocked: true,
      power: 170,
      preferRoles: ['强袭', '破盾'],
      short: '奥义伤害+28% · 余韵20%',
      desc: '镶着绯钻的红酒丝绒锁骨颈链，爆衣奥义伤害 +28%，释放奥义后保留 20% 绯欲余韵。',
      unlockHint: '初始闺房秘饰',
      stats: { ultBonus: 0.28, ultRefundLust: 20 },
    },
    {
      id: 'jade_bell',
      icon: '🔔',
      name: '催情金铃腰链',
      unlockStageId: 2,
      unlockBond: 6,
      power: 205,
      preferRoles: ['破盾', '强袭'],
      short: '战技额外破1盾 · 速度+8',
      desc: '随纤腰摆动叮当轻响的金铃红线，战技与奥义额外击碎 1 层护盾，速度 +8。',
      unlockHint: '通关 1-2 或任意伙伴好感 ♥6 解锁',
      stats: { extraBreak: 1, spdAdd: 8 },
    },
    {
      id: 'silk_cuffs',
      icon: '⛓️',
      name: '黑金锁腕丝带',
      unlockStageId: 3,
      power: 225,
      preferRoles: ['强袭', '破盾'],
      short: '弱点/破绽伤+24% · 生命+12%',
      desc: '缠绕皓腕的黑金真丝束带，命中弱点或【破绽】敌军时伤害 +24%，最大生命 +12%。',
      unlockHint: '通关 1-3 首领解锁',
      stats: { weakBonus: 0.24, hpPct: 0.12 },
    },
    {
      id: 'spring_pearl',
      icon: '🫧',
      name: '私汤湿纱珍珠扣',
      unlockStageId: 6,
      power: 245,
      preferRoles: ['治愈', '守护'],
      short: '治疗护盾+30% · 受击绯欲+12%',
      desc: '浸满雪泉幽香的温润珍珠胸扣，治疗与护盾技能效果 +30%，受击额外积攒 +12% 绯欲。',
      unlockHint: '通关 2-3 雪乃首领解锁',
      stats: { healShieldBonus: 0.30, hitLustBonus: 12, hpPct: 0.10 },
    },
    {
      id: 'crimson_goblet',
      icon: '🍷',
      name: '血月催情圣爵',
      unlockStageId: 9,
      power: 275,
      preferRoles: ['强袭', '破盾'],
      short: '伤害22%吸血 · 攻击+14%',
      desc: '女伯爵唇边沾染酒香的纯银圣爵，造成伤害的 22% 转化为自身生命恢复，攻击 +14%。',
      unlockHint: '通关 3-3 瑟琳娜首领解锁',
      stats: { lifesteal: 0.22, atkPct: 0.14 },
    },
    {
      id: 'fallen_halo',
      icon: '🕊️',
      name: '破戒纯白吊带',
      unlockStageId: 11,
      power: 295,
      preferRoles: ['守护', '治愈', '强袭'],
      short: '开局22%圣盾 · 双飞追击+35%',
      desc: '炽天使褪下的纯白蕾丝吊带袜，开局自带 22% 最大生命护盾，双飞追击伤害 +35%。',
      unlockHint: '通关 4-2 米迦勒首领解锁',
      stats: { startShieldPct: 0.22, chainBonus: 0.35, atkPct: 0.10 },
    },
    {
      id: 'succubus_tail',
      icon: '💜',
      name: '深渊魅魔尾环',
      unlockStageId: 12,
      unlockBond: 20,
      power: 340,
      preferRoles: ['强袭', '破盾'],
      short: '攻血+18% · 出手绯欲+15%',
      desc: '魅魔夜皇赐予的紫金心形尾环，生命与攻击 +18%，普攻与战技额外积攒 +15% 绯欲！',
      unlockHint: '通关 4-3 莉莉丝终章或任意伙伴好感 ♥20 解锁',
      stats: { atkPct: 0.18, hpPct: 0.18, gainLustBonus: 15 },
    },
  ]

  function relicById(id) {
    return CRUSADE_RELICS.find((r) => r.id === id) || null
  }

  // 全 20 位角色鲜明差异化性格人设与战斗贴耳引导台词（初期三选一初始宝贝严选 3 位反差感极强的 SR 少女，杜绝开局超模角色）
  const STARTER_IDS = [18, 8, 19]
  const PERSONA_META = {
    1: { tag: '清冷夜莺 · 露台羞恋', bio: '表面高冷寡言的观星弓姬，独处时却会红着耳根把裸背紫纱的系带塞进你掌心。' },
    2: { tag: '温柔圣母 · 湿纱祭司', bio: '总是包容一切的潮汐神殿祭司，一被你抱进怀里就会浑身发软破戒顺从。' },
    3: { tag: '古灵精怪 · 摇铃媚狐', bio: '爱恶作剧又极度怕痒的九尾灵狐，腰窝金铃一响就会主动凑过来讨亲亲。' },
    4: { tag: '霸道独占 · 赤龙女王', bio: '高高在上、嘴硬心热的真龙女皇，白天统御万军，入夜却霸道锁门不准你下龙榻。' },
    5: { tag: '妖艳火辣 · 艳舞女帝', bio: '举手投足皆是风情的红雾舞帝，最喜欢贴在你身上跳只给你一人看的脱衣舞。' },
    6: { tag: '露出羞耻 · 魔镜魔女', bio: '沉迷在等身魔镜前观察自己失态娇颜的紫月魔女，越羞耻魔力越汹涌。' },
    7: { tag: '冷面贴身 · 暗夜影刃', bio: '平时惜字如金的黑丝女刺客，夜里却会悄悄卸下匕首钻进你被窝贴着胸口睡。' },
    8: {
      tag: '口嫌体正直 · 纯情女骑',
      bio: '嘴上死守贞洁教条、一碰就结巴脸红的见习圣骑士，铠甲下却偷穿你送的白丝衬裙。',
      starterPitch: '「主、主人别盯得这么近……艾琳虽只是见习骑士，但只要您下令，就算去偷袭破防也会照做的！」',
      coachAim: '「主、主人请下令！先点选女敌暴露的敏感部位进攻，削弱她的羞耻防备心！」',
      coachKnead: '「唔……防备心降低了！虽、虽然很羞人……快趁现在偷袭她，按住画面来回滑动揉捏吧！」',
      coachUlt: '「她已经羞得站不稳了！快趁现在释放【绝顶大招】，一举褪去她那件衣衫！」',
      coachRedress: '「小心！被她羞怒反攻把衣服拢回去一件了……艾琳举盾护住您，我们再破防她一次！」',
    },
    9: { tag: '榨精痴女 · 魅魔夜皇', bio: '贪欢无度、心形魔尾时刻缠着你腰际的深渊夜皇，把榨干主人当作最高乐趣。' },
    10: { tag: '高傲毒舌 · 抖S女伯爵', bio: '端着红酒杯蔑视凡人的血月贵妇，一旦防线被撕开却比谁都敏感浪荡。' },
    11: { tag: '无垢堕天 · 纯白新娘', bio: '不谙世事的圣洁六翼天使，被你唤醒情欲后甘愿折翼化作最顺从的纯白花嫁。' },
    12: { tag: '绝对服从 · 跪侍女仆', bio: '把侍奉主人视作天职的皇家女仆长，深夜摇铃便会只穿束胸白丝跪在床头听候差遣。' },
    13: { tag: '热情奔放 · 异域舞姬', bio: '腰悬金铃的砂海舞娘，每赢下一场战斗都会拉着你的手去解开她一层红纱。' },
    14: { tag: '禁欲破戒 · 羞怯雪巫', bio: '长年清修怕冷的冰泉巫女，一沾上你的体温就像初雪融化般羞喘不止。' },
    15: { tag: '慵懒风情 · 烟管花魁', bio: '斜倚红绡帐吐着催情烟圈的大姐姐花魁，最爱拍着丰腴大腿哄你躺下享乐。' },
    16: { tag: '傲娇豪爽 · 绯海女匪', bio: '满口老娘、豪迈好胜的红发女海盗，被你扒光制服后却羞红着脸任你掌舵。' },
    17: { tag: '紧身束缚 · 抖M密探', bio: '身穿黑蕾丝拉链紧身衣的潜行密探，最享受被主人识破后绑在床头贴身审讯。' },
    18: {
      tag: '粘人小母猫 · 撒娇直球',
      bio: '脖系金铃、句句带“喵呜”的兽耳舞娘，最爱翻出软肚皮讨揉，对主人百依百顺。',
      starterPitch: '「主人选琥珀嘛喵～不仅替你把坏女人的衣服一件件抓破，回房肚皮也翻给你揉一整晚喵♥！」',
      coachAim: '「主人喵～先点她身上发亮的部位出招，琥珀替你把她的防备心挠碎喵！」',
      coachKnead: '「喵呜♥ 防备心降低啦！快趁现在偷袭她——按住她身子来回滑动揉捏喵！」',
      coachUlt: '「呼噜噜～揉到她浑身发软啦！快点发光的【绝顶大招】，把她那件衣服扒下来喵♥！」',
      coachRedress: '「喵啊！被她羞怒反击把衣服穿回去一件了……快在倒计时前重新破防她喵！」',
    },
    19: {
      tag: '真空星纱 · 温柔诱受',
      bio: '总贴在耳边呵热气挑逗的腹黑占星学徒，高开叉星纱底下真空上阵，最懂怎么撩拨人心。',
      starterPitch: '「呵呵，星盘早就算出主人会选人家啦～薄纱底下我可什么都没穿，先陪您去把前头的小妖精扒光吧♥」',
      coachAim: '「呵呵～主人想先看她脱哪一件呀？点选那个部位进攻，把她的防备心一点点融化吧♥」',
      coachKnead: '「嗯哼♥ 防备心破开咯～快趁现在偷袭她！按住鼠标或手指在她身上滑动揉捏吧～」',
      coachUlt: '「听她喘得多可怜呀……快接【绝顶大招】，慢～慢把她这件衣服褪下来吧♥」',
      coachRedress: '「哎呀，让她害羞反扑把衣服拢回去了呢～别急，人家给您回口血，继续欺负她♥」',
    },
    20: { tag: '俏皮挑逗 · 偷心怪盗', bio: '喜欢留预告函恶作剧的丝巾怪盗娘，一旦失手被擒就会乖乖递上丝巾任你绑缚。' },
  }

  // 三部位分件褪衣配置（胸衣 / 腰裙 / 腿袜）与各女首领专属衣物名称
  // 31 幅 UR + SSR 女伴（盛装 + 闺房褪衣 CG）与全部 6 位可脱衣女首领（穿衣态 + 羞红褪衣态）手绘级半闭/全闭眨眼精灵图集映射
  // 格式：[原图宽 iw, 原图高 ih, 贴片X bx, 贴片Y by, 贴片宽 bw, 贴片高 bh, 图集半闭X axHalf, 图集Y ay, 图集全闭X axClosed]
  const PORTRAIT_BLINK_ATLAS = {
    'asset1.webp': [1024, 1536, 411, 74, 150, 100, 0, 0, 152],
    'asset2.webp': [1024, 1536, 422, 77, 146, 92, 304, 0, 452],
    'asset3.webp': [1024, 1536, 461, 109, 134, 72, 600, 0, 736],
    'asset4.webp': [1024, 1536, 433, 98, 150, 78, 0, 102, 152],
    'asset9.webp': [540, 1216, 195, 223, 162, 78, 304, 102, 468],
    'asset10.webp': [540, 1216, 198, 197, 150, 74, 632, 102, 784],
    'asset11.webp': [540, 1216, 186, 197, 172, 80, 0, 182, 174],
    'asset12.webp': [540, 1216, 190, 212, 158, 78, 348, 182, 508],
    'asset13.webp': [540, 1216, 199, 200, 156, 80, 668, 182, 826],
    'asset14.webp': [540, 1216, 204, 209, 142, 68, 0, 264, 144],
    'asset15.webp': [540, 1216, 181, 197, 170, 82, 288, 264, 460],
    'asset16.webp': [540, 1216, 184, 205, 158, 82, 632, 264, 792],
    'boudoir1.webp': [540, 972, 189, 97, 154, 110, 0, 348, 156],
    'boudoir2.webp': [540, 972, 172, 98, 152, 114, 312, 348, 466],
    'boudoir3.webp': [540, 972, 211, 114, 144, 102, 620, 348, 766],
    'boudoir4.webp': [540, 1216, 190, 235, 162, 84, 0, 464, 164],
    'boudoir9.webp': [540, 1216, 217, 256, 158, 84, 328, 464, 488],
    'boudoir10.webp': [540, 1216, 208, 234, 162, 88, 648, 464, 812],
    'boudoir11.webp': [540, 1216, 183, 242, 160, 80, 0, 554, 162],
    'boudoir12.webp': [540, 1216, 199, 249, 172, 94, 324, 554, 498],
    'boudoir13.webp': [540, 1216, 218, 268, 166, 90, 672, 554, 840],
    'boudoir14.webp': [540, 1216, 201, 262, 166, 86, 0, 650, 168],
    'boudoir15.webp': [540, 1216, 167, 257, 178, 92, 336, 650, 516],
    'boudoir16.webp': [540, 960, 153, 206, 126, 68, 696, 650, 824],
    'enemy_01_moth.webp': [480, 644, 194, 153, 106, 52, 0, 744, 108],
    'strip_pose_moth.webp': [480, 644, 194, 153, 106, 52, 216, 744, 324],
    'strip_pose_9.webp': [540, 1216, 196, 224, 162, 80, 432, 744, 596],
    'strip_pose_10.webp': [540, 1216, 198, 200, 150, 74, 0, 826, 152],
    'strip_pose_11.webp': [540, 1216, 188, 199, 168, 78, 304, 826, 474],
    'strip_pose_14.webp': [540, 1216, 204, 209, 142, 68, 644, 826, 788],
    'strip_pose_16.webp': [540, 1216, 184, 205, 158, 82, 0, 906, 160],
  }

  function eyelids(key) {
    return PORTRAIT_BLINK_ATLAS[key] || window.StarBlink?.handDrawn?.[key]
  }

  function smooth01(e0, e1, x) {
    const t = Math.max(0, Math.min(1, (x - e0) / Math.max(1e-6, e1 - e0)))
    return t * t * (3 - 2 * t)
  }
  const STRIP_PARTS = [
    { key: 'chest', icon: '👙', name: '胸衣', label: '胸衣', aimKey: 'chest', yPct: 33 },
    { key: 'waist', icon: '🎀', name: '腰裙', label: '腰裙', aimKey: 'core', yPct: 54 },
    { key: 'legs', icon: '🧦', name: '腿袜', label: '腿袜', aimKey: 'limb', yPct: 76 },
  ]
  const BOSS_GARMENTS = {
    moth: { chest: '黑金紧身胸衣', waist: '蝶翼束腰裙甲', legs: '暗夜贴腿长靴' },
    16: { chest: '船长蕾丝束胸', waist: '皮扣热裤腰封', legs: '黑丝网袜长靴' },
    14: { chest: '巫女白羽织襟', waist: '冰蓝腰带罗裙', legs: '纯白蕾丝长袜' },
    10: { chest: '红丝绒抹胸裙', waist: '暗金束腰礼裙', legs: '吊带黑丝长袜' },
    11: { chest: '圣洁蕾丝胸衣', waist: '纯白花嫁束腰', legs: '白丝吊带圣袜' },
    9: { chest: '紫金魅魔胸衣', waist: '暗夜蕾丝短裙', legs: '魅魔吊带黑丝' },
  }

  // 20 位成年女性伙伴完整 RPG 数值、属性、职能、三技能、12 套第二形态闺房 CG 与爆衣奥义台词
  const ROSTER = [
    {
      id: 1, title: '月影', name: '紫弦', rank: 'SSR', element: '月', role: '强袭', job: '星月弓姬',
      hpBase: 920, atkBase: 245, spd: 118, stripArt: 'boudoir1.webp',
      basic: { name: '星矢连射', desc: '射出月华箭矢造成 100% 月属性伤害，恢复 1 点战技点。' },
      skill: { name: '弦月穿心', kind: 'single', mult: 1.95, vuln: 2, desc: '狙击选中敌方造成 195% 月属性重创，并附加 2 回合【破绽】（受伤 +25%）。' },
      ult: { name: '绯月绝恋 · 终焉一矢', kind: 'single', mult: 3.05, desc: '满绯欲解放裸背星纱，主目标 305% 暴击月光箭雨并溅射全场、击碎 2 层护盾！' },
      whisper: '「弓弦替团长拉满了……瞄准它的弱点射穿之后，今晚露台的紫纱随你解开。」',
      hitLine: '「唔嗯……肩带被震松了……别盯着人家看，下一箭一定讨回来！」',
      cutinLine: '「身体烫得拉不住弓弦了……团长，把积攒的绯欲全部射进去吧♥！」',
      boudoirLine: '「裸背的系带已经落在你掌心了……今夜不看星图，只许看着我亲。」',
    },
    {
      id: 2, title: '碧海', name: '璃歌', rank: 'SSR', element: '水', role: '治愈', job: '潮汐祭司',
      hpBase: 1080, atkBase: 195, spd: 108, stripArt: 'boudoir2.webp',
      basic: { name: '潮音水弹', desc: '凝结潮汐水珠造成 100% 水属性伤害，恢复 1 点战技点。' },
      skill: { name: '圣泉甘露', kind: 'heal', mult: 1.45, desc: '召唤温暖私汤泉涌，为全体出战姐妹恢复 145% 攻击 +18% 上限生命值。' },
      ult: { name: '沧海春宵 · 湿身圣咏', kind: 'healAttack', mult: 2.15, desc: '珍珠微纱尽湿，席卷敌阵造成 215% 水属性冲击并为全队大幅回血与赋盾！' },
      whisper: '「受伤了就缩进我怀里……祭司的圣泉和身子，整晚都替团长温着。」',
      hitLine: '「呀啊……白纱被溅湿贴在胸口了……心跳好快……」',
      cutinLine: '「泉水把全身都浸热了……团长抱紧我，一起迎接这阵潮涌吧♥！」',
      boudoirLine: '「水珠顺着锁骨滑进去了……这池烛光私汤，今晚只陪你一个人泡到天亮。」',
    },
    {
      id: 3, title: '白狐', name: '绯雪', rank: 'SSR', element: '风', role: '破盾', job: '九尾灵枪',
      hpBase: 960, atkBase: 238, spd: 124, stripArt: 'boudoir3.webp',
      basic: { name: '灵狐掠影', desc: '轻盈突刺造成 100% 风属性伤害，恢复 1 点战技点。' },
      skill: { name: '千樱破甲枪', kind: 'break', mult: 1.75, desc: '旋转红线银枪造成 175% 风属性伤害，无视属性直接击碎 2 层弱点护盾！' },
      ult: { name: '九尾迷情 · 红绡乱舞', kind: 'single', mult: 2.95, desc: '褪去巫女外褂解放九尾妖力，造成 295% 毁灭连击并提升自身攻击 25%！' },
      whisper: '「腰窝的金铃一晃就响～团长下令吧，狐狸替你把它的护甲挑开！」',
      hitLine: '「呜喵！外褂滑下来了……不许趁战斗偷瞄狐狸的红蕾丝啦！」',
      cutinLine: '「九条尾巴都热得竖起来了……看招！打赢这场就钻进团长被窝领赏♥！」',
      boudoirLine: '「红线和金铃都缠在你手腕上了……今晚狐狸的耳朵和尾巴根，任凭团长欺负。」',
    },
    {
      id: 4, title: '赤龙', name: '焰姬', rank: 'UR', element: '火', role: '强袭', job: '赤龙女王',
      hpBase: 1180, atkBase: 285, spd: 115, stripArt: 'boudoir4.webp',
      basic: { name: '龙炎吐息', desc: '挥洒灼热龙焰造成 105% 火属性伤害，恢复 1 点战技点。' },
      skill: { name: '黑曜焚城', kind: 'aoe', mult: 2.05, vuln: 2, desc: '倾泻王权龙火横扫敌方全体造成 205% 火属性爆发，并灼烧软化护甲 2 回合！' },
      ult: { name: '赤龙天陨 · 龙榻臣服', kind: 'aoe', mult: 3.35, desc: 'UR 女皇龙榻金身解放，轰出 335% 焚天真火横扫全场并击碎 3 层弱点护盾！' },
      whisper: '「本王亲自替你压阵，区区孽畜也敢挡路？打完早点回寝宫侍奉本王。」',
      hitLine: '「啧……黑丝腿环被蹭乱了，竟敢惹火本王！」',
      cutinLine: '「龙火把胸口烧得滚烫……睁大眼看着，这一击连同本王的炽热一并赐予你♥！」',
      boudoirLine: '「王冠早卸了，黑丝长腿也缠在你腰上了……天亮之前不准下本王的龙榻。」',
    },
    {
      id: 5, title: '绯红', name: '绛雪', rank: 'SR', element: '火', role: '强袭', job: '绯焰女帝',
      hpBase: 900, atkBase: 222, spd: 111,
      basic: { name: '红莲火扇', desc: '扇出绯红火羽造成 100% 火属性伤害，恢复 1 点战技点。' },
      skill: { name: '迷情焰舞', kind: 'aoe', mult: 1.65, desc: '贴身旋舞引爆全场火印，对敌方全体造成 165% 火属性群伤！' },
      ult: { name: '绯焰焚宵 · 艳帝盛装', kind: 'single', mult: 2.75, desc: '吊带红裙烈焰绽放，造成 275% 火属性爆发并击碎 2 层护盾！' },
      whisper: '「红雾漫上来的时候，记得牵紧本帝的手哦。」',
      hitLine: '「嗯哼……吊带袜扣子差点崩开，好险……」',
      cutinLine: '「热得受不了了……让这团欲火把它们统统烧成灰烬♥！」',
      boudoirLine: '「欠你的那支贴身脱衣舞，今晚关起门跳到你满意为止。」',
    },
    {
      id: 6, title: '紫月', name: '瑶光', rank: 'SR', element: '月', role: '破盾', job: '月影魔女',
      hpBase: 890, atkBase: 218, spd: 114,
      basic: { name: '紫晶星芒', desc: '折射紫月魔弹造成 100% 月属性伤害，恢复 1 点战技点。' },
      skill: { name: '月镜碎甲', kind: 'break', mult: 1.7, vuln: 2, desc: '降下紫月重力场造成 170% 月属性伤害，击碎 2 层护盾并附加破绽。' },
      ult: { name: '暗夜星暴 · 魔女沉沦', kind: 'single', mult: 2.72, desc: '半透紫纱魔力暴走，倾泻 272% 月属性奥义重击！' },
      whisper: '「魔镜里照出的可不是怪物……是团长刚才偷瞄我胸口的眼神哦。」',
      hitLine: '「呀……薄纱袖口被扯开了……」',
      cutinLine: '「魔力在血管里发烫……替人家接住这发禁忌星暴♥！」',
      boudoirLine: '「白丝长腿都盘在你膝上了……今晚教教魔女什么叫真正的快乐好不好？」',
    },
    {
      id: 7, title: '翡翠', name: '夜莺', rank: 'SR', element: '风', role: '破盾', job: '翡翠影刃',
      hpBase: 870, atkBase: 228, spd: 128,
      basic: { name: '疾风割裂', desc: '瞬身挥刃造成 100% 风属性伤害，恢复 1 点战技点。' },
      skill: { name: '影袭破绽', kind: 'break', mult: 1.76, desc: '绕至死角刺击造成 176% 风属性伤害，直接削去 2 层弱点护盾！' },
      ult: { name: '翠影绝杀 · 贴身暗香', kind: 'single', mult: 2.8, desc: '黑丝影刃极速连斩，造成 280% 风属性致命暴击！' },
      whisper: '「影子已经贴到它背后了……只要团长一声令下。」',
      hitLine: '「唔……皮带勒进大腿肉里了……」',
      cutinLine: '「呼吸乱成这样还怎么潜行……一鼓作气解决它，回去让你抱紧♥！」',
      boudoirLine: '「匕首卸在枕边了……今晚不巡夜，就贴在你胸口睡一整晚。」',
    },
    {
      id: 8, title: '圣辉', name: '艾琳', rank: 'SR', element: '光', role: '守护', job: '圣光女骑士',
      hpBase: 1220, atkBase: 185, spd: 102,
      basic: { name: '圣剑斩击', desc: '挥动圣光长剑造成 100% 光属性伤害，恢复 1 点战技点。' },
      skill: { name: '圣誓白丝壁垒', kind: 'shield', mult: 1.55, desc: '展开圣洁光翼，为全队附加相当于 155% 攻击 +15% 生命的坚固护盾！' },
      ult: { name: '破戒圣裁 · 骑士献身', kind: 'shieldAttack', mult: 2.35, desc: '轰出 235% 光属性裁决之剑，同时为全队刷新高额圣光护盾！' },
      whisper: '「纯白胸甲底下只穿了团长送的丝绸衬裙……无论什么攻击我都会挡在你身前！」',
      hitLine: '「啊……铠甲系带松了……女骑士绝不会后退半步！」',
      cutinLine: '「连圣光都变得这么羞人滚烫……为了团长，艾琳甘愿献出一切♥！」',
      boudoirLine: '「盔甲全都卸下来了……只剩这双白丝长袜，今晚任凭团长发落。」',
    },
    {
      id: 9, title: '魅夜', name: '莉莉丝', rank: 'UR', element: '月', role: '强袭', job: '深渊魅魔夜皇',
      hpBase: 1150, atkBase: 292, spd: 122, stripArt: 'boudoir9.webp',
      basic: { name: '魅尾鞭挞', desc: '心形魔尾抽击造成 105% 月属性伤害，恢复 1 点战技点。' },
      skill: { name: '摄魂榨取', kind: 'drain', mult: 2.0, desc: '魅惑侵蚀敌方造成 200% 月属性伤害，并将伤害的 35% 转化为全队生命！' },
      ult: { name: '深渊春梦 · 夜皇骑乘', kind: 'aoe', mult: 3.4, desc: 'UR 魅魔紫纱真身解放，席卷敌阵 340% 毁灭暴击并为全队灌注 +30% 绯欲！' },
      whisper: '「尾巴尖已经缠住团长的腰了哦……快下令吧，早点打完早点回寝宫喂饱我♥」',
      hitLine: '「唔嗯♥ 这种程度的小刺激，只会让魅魔越来越兴奋呢～」',
      cutinLine: '「哈啊……浑身都在发烫发颤……把你的精气连同灵魂统统献给本皇吧♥！」',
      boudoirLine: '「居然把魅魔夜皇宠到腿软求饶……今晚整座深渊王座，本皇亲自骑乘侍寝。」',
    },
    {
      id: 10, title: '血月', name: '瑟琳娜', rank: 'UR', element: '火', role: '强袭', job: '绯红伯爵夫人',
      hpBase: 1140, atkBase: 288, spd: 116, stripArt: 'boudoir10.webp',
      basic: { name: '猩红酒刃', desc: '晃动红酒化刃造成 105% 火属性伤害，恢复 1 点战技点。' },
      skill: { name: '鲜血盛宴', kind: 'drain', mult: 1.98, vuln: 2, desc: '撕裂敌方造成 198% 火属性伤害，附加 2 回合破绽并汲取生命恢复全队。' },
      ult: { name: '血月赐爵 · 绯红初拥', kind: 'aoe', mult: 3.32, desc: '高开叉红丝绒绽放血月领域，横扫全场造成 332% 火属性致命斩杀！' },
      whisper: '「高脚杯里晃着的是红酒还是你的心跳？打赢这场，把脖子凑过来让本夫人尝一口。」',
      hitLine: '「嘶……红酒洒进乳沟里了，连吊带都湿透了……」',
      cutinLine: '「多么甜美的躁动……在本夫人的裙摆下化作灰烬吧♥！」',
      boudoirLine: '「胸口的酒痕还没干呢……还不快低头替本夫人一寸寸舔干净？」',
    },
    {
      id: 11, title: '堕天', name: '米迦勒', rank: 'UR', element: '光', role: '治愈', job: '失乐园炽天使',
      hpBase: 1260, atkBase: 265, spd: 114, stripArt: 'boudoir11.webp',
      basic: { name: '圣羽光辉', desc: '挥洒金羽造成 105% 光属性伤害，恢复 1 点战技点。' },
      skill: { name: '圣堕恩典', kind: 'heal', mult: 1.65, buffAtk: true, desc: '张开六翼圣光，为全队恢复 165% 攻击 +22% 生命并赋予攻击增幅！' },
      ult: { name: '失乐园神迹 · 折翼沉沦', kind: 'healAttack', mult: 2.65, desc: '纯白婚纱束衣解放，轰出 265% 炽天圣焰破盾并令全队满溢回春！' },
      whisper: '「纯白羽翼一碰到团长的手就烫得发抖……今晚带我一起堕落好不好？」',
      hitLine: '「啊……光环歪了，白纱胸衣裂开了一道口子……」',
      cutinLine: '「神明已经闭上眼了……抱紧我，见证天使为你堕落的极乐神迹♥！」',
      boudoirLine: '「光环掉在枕头边了……教教什么都不懂的天使，什么叫人间欢愉吧……」',
    },
    {
      id: 12, title: '金蔷薇', name: '薇薇安', rank: 'SSR', element: '光', role: '守护', job: '皇家女仆长',
      hpBase: 1160, atkBase: 205, spd: 109, stripArt: 'boudoir12.webp',
      basic: { name: '银盘飞刃', desc: '优雅挥击造成 100% 光属性伤害，恢复 1 点战技点。' },
      skill: { name: '贴身侍奉礼仪', kind: 'shield', mult: 1.5, buffAtk: true, desc: '奉上皇家红茶，为全队张开 150% 护盾并提升全队攻击力 20%！' },
      ult: { name: '女仆长的秘密特训', kind: 'shieldAttack', mult: 2.5, desc: '解开法式束胸围裙释放 250% 光属性华丽连击，并为全队补充厚实护盾！' },
      whisper: '「热茶、薰香和暖床都备妥了……主人若想先品尝女仆长，随时可以摇铃。」',
      hitLine: '「呀……蕾丝围裙扣子崩开了，有失女仆体统……」',
      cutinLine: '「弄脏主人的视线不可饶恕……请欣赏女仆长毫无保留的贴身侍奉♥！」',
      boudoirLine: '「白丝吊带还留着为你沏茶时的余温……今晚女仆长跪在床边听候差遣。」',
    },
    {
      id: 13, title: '幻纱', name: '莎乐美', rank: 'SSR', element: '火', role: '破盾', job: '砂海魅舞娘',
      hpBase: 940, atkBase: 242, spd: 125, stripArt: 'boudoir13.webp',
      basic: { name: '金铃旋舞', desc: '腰链飞旋造成 100% 火属性伤害，恢复 1 点战技点。' },
      skill: { name: '七重幻纱破', kind: 'break', mult: 1.8, vuln: 2, desc: '魅惑贴身热舞造成 180% 火属性伤害，击碎 2 层护盾并令敌方酥麻破防！' },
      ult: { name: '砂海极乐 · 面纱滑落', kind: 'single', mult: 2.92, desc: '摘下面纱释放 292% 火属性狂热舞步，瞬间榨干敌方防线！' },
      whisper: '「赢下一场，腰上的金链就由团长亲手解开一圈哦～」',
      hitLine: '「唔……金鳞胸衣勒得好紧，汗都流进肚脐了……」',
      cutinLine: '「面纱摘下来了……看着我的眼睛，沉溺在这支极乐艳舞里吧♥！」',
      boudoirLine: '「跳得浑身香汗淋漓……还不快抱我去波斯软毯上好好疼爱？」',
    },
    {
      id: 14, title: '霜华', name: '雪乃', rank: 'SSR', element: '水', role: '守护', job: '冰泉雪巫女',
      hpBase: 1120, atkBase: 215, spd: 106, stripArt: 'boudoir14.webp',
      basic: { name: '冰晶折扇', desc: '挥扇凝冰造成 100% 水属性伤害，恢复 1 点战技点。' },
      skill: { name: '雪夜私汤结界', kind: 'shield', mult: 1.52, desc: '唤起雾气缭绕的冰泉护幕，为全队提供 152% 护盾并减免来袭伤害。' },
      ult: { name: '破戒吹雪 · 湿羽抱拥', kind: 'shieldAttack', mult: 2.55, desc: '白羽织滑落露出冰蓝蕾丝，释放 255% 极寒风暴击碎 2 层护盾并庇护全军！' },
      whisper: '「羽织湿透贴在身上好凉……打完这场，躲进团长怀里捂热好不好？」',
      hitLine: '「呀啊……白羽织滑到腰下了，冰蓝蕾丝都被看光了……」',
      cutinLine: '「冰雪全被你的体温融化了……巫女今晚彻底破戒了♥！」',
      boudoirLine: '「雪夜私汤冒着热气呢……过来替我解开湿透的腰带，陪你泡到天明。」',
    },
    {
      id: 15, title: '冥蝶', name: '椿', rank: 'SSR', element: '月', role: '治愈', job: '彼岸大花魁',
      hpBase: 1090, atkBase: 212, spd: 107, stripArt: 'boudoir15.webp',
      basic: { name: '紫烟迷蝶', desc: '轻吐烟圈化蝶造成 100% 月属性伤害，恢复 1 点战技点。' },
      skill: { name: '红绡催情香', kind: 'heal', mult: 1.48, buffAtk: true, desc: '点燃花魁秘香，恢复全队 148% 生命并为全队注入 +20% 绯欲值！' },
      ult: { name: '彼岸春宵 · 花魁膝枕', kind: 'healAttack', mult: 2.38, desc: '黑金和服半褪显露绯红蕾丝束衣，造成 238% 月属性魅惑冲击并大幅治愈全队！' },
      whisper: '「烟管里的催情香才燃了一半……枕在姐姐软绵绵的大腿上歇会儿？」',
      hitLine: '「呼……发簪晃松了，红蕾丝胸衣都露出来了呢……」',
      cutinLine: '「良宵苦短，奴家这就用红绡帐里的秘术送它上路♥！」',
      boudoirLine: '「发簪散了一枕头……不愧是奴家看中的冤家，今晚红绡帐里不醉不归。」',
    },
    {
      id: 16, title: '怒涛', name: '卡琳娜', rank: 'SSR', element: '风', role: '强袭', job: '绯海女船长',
      hpBase: 1040, atkBase: 246, spd: 117, stripArt: 'boudoir16.webp',
      basic: { name: '海盗火铳', desc: '拔枪轰击造成 100% 风属性伤害，恢复 1 点战技点。' },
      skill: { name: '狂澜登舷斩', kind: 'aoe', mult: 1.72, buffAtk: true, desc: '率队排炮齐射对敌方全体造成 172% 风属性群伤，并振奋全队攻击力 20%！' },
      ult: { name: '怒涛舰炮 · 船长室征服', kind: 'single', mult: 2.98, desc: '敞开船长红袍齐射 298% 狂风炮火，瞬间轰碎敌军甲胄！' },
      whisper: '「战利品归你，船长室的大床也归你！跟老娘并肩大干一场吧！」',
      hitLine: '「啧！紧身皮束衣都被划开一道缝！」',
      cutinLine: '「全舰主炮对准核心——打赢这场回船长室喝交杯酒♥！」',
      boudoirLine: '「输给你的雄风了……船长帽归你戴，今晚这具身子归你掌舵！」',
    },
    {
      id: 17, title: '夜影', name: '罗莎', rank: 'SR', element: '月', role: '破盾', job: '假面女密探',
      hpBase: 880, atkBase: 224, spd: 129,
      basic: { name: '暗香飞针', desc: '射出淬毒银针造成 100% 月属性伤害，恢复 1 点战技点。' },
      skill: { name: '蕾丝绞杀索', kind: 'break', mult: 1.74, vuln: 2, desc: '贴身缠绕造成 174% 月属性伤害，击碎 2 层护盾并暴露敌方弱点。' },
      ult: { name: '假面卸落 · 密探臣服', kind: 'single', mult: 2.76, desc: '黑蕾丝紧身衣极速突刺，造成 276% 月属性致命一击！' },
      whisper: '「紧身衣拉链卡在胸口了……打完这场帮我拉下来好不好？」',
      hitLine: '「唔……蕾丝眼罩歪了……」',
      cutinLine: '「底牌和弱点全看穿了——一击贯穿它♥！」',
      boudoirLine: '「既然摘下了密探的假面，团长可要一辈子贴身收留我了。」',
    },
    {
      id: 18, title: '双生', name: '琥珀', rank: 'SR', element: '风', role: '强袭', job: '金铃猫舞娘',
      hpBase: 890, atkBase: 220, spd: 126,
      basic: { name: '猫爪挠击', desc: '灵巧飞扑造成 100% 风属性伤害，恢复 1 点战技点。' },
      skill: { name: '金铃急旋', kind: 'single', mult: 1.85, desc: '摇响颈间金铃连续抓击，造成 185% 风属性高暴击伤害！' },
      ult: { name: '猫娘发情夜 · 狂乱抓击', kind: 'single', mult: 2.74, desc: '金纱飞扬疾风乱舞，造成 274% 风属性爆发连打！' },
      whisper: '「喵呜～团长摸摸我的猫耳朵，人家打怪会更卖力哦！」',
      hitLine: '「喵啊！肚皮上的金链晃得好痒！」',
      cutinLine: '「浑身热得直打呼噜喵……看琥珀把坏家伙抓成碎片♥！」',
      boudoirLine: '「肚皮都翻给团长揉了喵……今晚就蜷在你怀里睡，不准推开我！」',
    },
    {
      id: 19, title: '星纱', name: '露娜', rank: 'SR', element: '水', role: '治愈', job: '幻镜占星师',
      hpBase: 980, atkBase: 192, spd: 110, voiceLabel: '学姐温软耳语',
      basic: { name: '星盘水光', desc: '引动星露造成 100% 水属性伤害，恢复 1 点战技点。' },
      skill: { name: '星辉霁月露', kind: 'heal', mult: 1.4, desc: '降下清澈星露，恢复全队 140% 攻击 +16% 生命并抚平伤痛。' },
      ult: { name: '命定侍寝夜 · 星河倾泻', kind: 'healAttack', mult: 2.25, desc: '高开叉星纱飞舞，造成 225% 水属性星河冲击并治愈全军！' },
      whisper: '「星盘算出今晚宜讨伐、更宜侍寝……薄纱底下我可什么都没穿哦。」',
      hitLine: '「呀……高开叉裙摆被风吹起来了……」',
      cutinLine: '「群星都在见证我们的契约……化作星河淹没它吧♥！」',
      boudoirLine: '「占卜早就告诉我今晚会彻底属于你……快掀开星纱进来吧。」',
    },
    {
      id: 20, title: '绯羽', name: '克洛伊', rank: 'SR', element: '火', role: '破盾', job: '丝巾怪盗娘',
      hpBase: 900, atkBase: 225, spd: 123, voiceLabel: '怪盗挑逗媚音',
      basic: { name: '绯羽飞牌', desc: '掷出火焰塔罗造成 100% 火属性伤害，恢复 1 点战技点。' },
      skill: { name: '偷香盗甲术', kind: 'break', mult: 1.78, buffAtk: true, desc: '华丽掠过敌身造成 178% 火属性伤害，窃取 2 层护盾并鼓舞全队！' },
      ult: { name: '怪盗预告函 · 偷心礼花', kind: 'single', mult: 2.78, desc: '燕尾礼服之下黑丝闪耀，引爆 278% 绚烂火焰礼花！' },
      whisper: '「怪盗今晚先替团长偷走魔物的核心，回房再偷走你的心～」',
      hitLine: '「唔嗯……束腰马甲扣子松了一颗！」',
      cutinLine: '「华丽谢幕的时间到啦——连同你的视线一起夺走♥！」',
      boudoirLine: '「失手被团长抓个正着……丝巾给你，今晚怪盗甘愿被你绑在床头。」',
    },
  ].map((h) => {
    const pm = PERSONA_META[h.id] || { tag: '绯夜佳人 · 贴身侍奉', bio: h.whisper }
    return {
      ...h,
      full: h.title + '·' + h.name,
      fxId: FX_BY_ID[h.id] || 1,
      voiceType: VOICE_BY_ID[h.id] || 1,
      personaTag: pm.tag,
      personaBio: pm.bio,
      starterPitch: pm.starterPitch || h.whisper,
      coachLines: {
        aim: pm.coachAim || `「团长，先点选她身上的敏感部位集中进攻，瓦解她的防备心！」`,
        knead: pm.coachKnead || `「防备心降低了！快趁现在偷袭她——按住部位来回滑动揉捏♥！」`,
        ult: pm.coachUlt || `「她已经浑身酥软了！快点【绝顶大招】缓慢褪去她这件衣衫♥！」`,
        redress: pm.coachRedress || `「小心！被她羞怒反攻把衣服拢回去了，防备心也回升了，快集中破防打断她！」`,
      },
    }
  })

  // 敌军四大暗黑特性词条（催情魔香 / 重铠铁壁 / 狂暴魔核 / 魅咒女皇）
  const FOE_TRAITS = {
    aphro: { key: 'aphro', icon: '♥', label: '催情魔香', aura: '#ff4da6', desc: '未破防魔障减伤 32%；散播【♥催情缠绕】并以【魅惑榨取】引爆催情夺取绯欲回血！' },
    armor: { key: 'armor', icon: '🛡', label: '重铠铁壁', aura: '#7dc4ff', desc: '未破防重甲减免 46% 伤害，但护盾被击碎时承受 1.82× 破甲崩解重创！' },
    fury: { key: 'fury', icon: '🔥', label: '狂暴魔核', aura: '#ff6a4d', desc: '未破防魔障减伤 32%；高频酝酿致命蓄击，弱点破盾打断可夺取 +25% 全队绯欲与 +1✦！' },
    queen: { key: 'queen', icon: '👑', label: '魅咒女皇', aura: '#ffd37a', desc: '半血锁血触发【二阶狂暴觉醒】重铸护盾并褪衣暴走，施放魅惑榨取与终焉杀招！' },
  }

  // 20 种暗黑成人奇幻敌军原画图鉴（覆盖 4 章 12 关全部主怪、前排护卫与深渊蛛皇试炼）
  const ENEMY_BESTIARY = [
    { art: 'enemy_01_moth.webp', name: '裂隙噬香魅蛾姬', stage: '1-1', trait: 'aphro', desc: '振翅播撒催情星粉的暗夜蛾妖姬，专门诱惑防备松懈的女伴。' },
    { art: 'enemy_02_jelly.webp', name: '潮汐噬梦水母妖', stage: '1-2 前排', trait: 'aphro', desc: '半透明珠光伞冠下垂落麻痹触须的深海妖灵。' },
    { art: 'enemy_03_siren.webp', name: '深海触手海妖姬', stage: '1-2', trait: 'aphro', desc: '驱使湿滑巨型章鱼触手缠绕猎物双腿的深渊海妖。' },
    { art: 'enemy_04_harpy_guard.webp', name: '翡翠疾风翼妖侍', stage: '1-3 前排', trait: 'fury', desc: '盘旋于灯塔风暴中的翠羽鹰身女妖斥候。' },
    { art: 'enemy_05_harpy_queen.webp', name: '翡翠魅影翼魔皇', stage: '1-3 首领', trait: 'fury', desc: '统御风暴裂隙的金角翼魔女王，双翼携雷霆俯冲撕裂防线。' },
    { art: 'enemy_06_flower_nymph.webp', name: '绯雾催情花妖姬', stage: '2-1 前排', trait: 'aphro', desc: '浸浴在粉色温泉雾气中的食人花妖，吐息甜腻催情。' },
    { art: 'enemy_07_gazer.webp', name: '紫月窥视魔眼妖', stage: '2-1', trait: 'aphro', desc: '潜伏私汤迷雾深处的禁忌魔眼，粉紫触须会偷窥并唤醒羞耻心。' },
    { art: 'enemy_08_knight_guard.webp', name: '断剑秘银魔甲卫', stage: '2-2 前排', trait: 'armor', desc: '被魅雾侵蚀的古代秘银重甲哨兵，持巨盾死守禁泉石阶。' },
    { art: 'enemy_09_armor_lord.webp', name: '失控圣铠处刑者', stage: '2-2', trait: 'armor', desc: '黑金大圣堂重铠巨像，挥舞缠绕紫雾锁链的符文大剑。' },
    { art: 'enemy_10_frost_wolf.webp', name: '寒泉护法冰晶狼', stage: '2-3 前排', trait: 'fury', desc: '守护雪巫女私汤的冰晶魔狼，吐出冰蓝与绯粉交织的寒雾。' },
    { art: 'enemy_11_velvet_moth.webp', name: '催情毒粉夜蛾姬', stage: '3-1 前排', trait: 'aphro', desc: '身着吊带束衣的夜蛾小恶魔，挥洒心形催情孢子。' },
    { art: 'enemy_12_butterfly_dryad.webp', name: '红绡催情蝶妖姬', stage: '3-1', trait: 'aphro', desc: '古堡前庭的荆棘红蝶妖姬，令闯入者浑身酥软求欢。' },
    { art: 'enemy_13_rose_golem.webp', name: '蔷薇铁处女魔像', stage: '3-2 前排', trait: 'armor', desc: '镶嵌血色蔷薇与黑瓷金纹的哥特机械魔偶，双刃凌厉。' },
    { art: 'enemy_14_inquisitor.webp', name: '暗夜血铠审判者', stage: '3-2', trait: 'armor', desc: '镇守伯爵寝殿长廊的猩红重铠死骑，长戟燃着血焰。' },
    { art: 'enemy_15_vamp_bat.webp', name: '猩红夜蝠魅魔侍', stage: '3-3 前排', trait: 'aphro', desc: '血月女伯爵豢养的吸血夜蝠眷属，擅长吸取精力与催情。' },
    { art: 'enemy_16_dragon_guard.webp', name: '熔岩龙鳞黑骑士', stage: '4-1 前排', trait: 'armor', desc: '身披龟裂熔岩黑龙鳞甲的王座禁卫，炽热长枪势不可挡。' },
    { art: 'enemy_17_obsidian_dragon.webp', name: '黑曜烬火孽龙皇', stage: '4-1', trait: 'fury', desc: '盘踞绯夜王座黑阶的远古黑曜魔龙，龙息焚天裂地。' },
    { art: 'enemy_18_fallen_valkyrie.webp', name: '失乐园堕羽女武神', stage: '4-2 前排', trait: 'fury', desc: '头顶荆棘碎环的黑翼堕落女武神，紫雷圣剑锋芒逼人。' },
    { art: 'enemy_19_succubus_guard.webp', name: '深渊魅魔禁卫姬', stage: '4-3 前排', trait: 'aphro', desc: '莉莉丝麾下最妖艳的紫金魔甲禁卫，手中粉焰长鞭专抽敏感带。' },
    { art: 'enemy_20_arachne_queen.webp', name: '绯梦丝巢蛛皇·阿拉克涅', stage: '深渊试炼', trait: 'aphro', desc: '盘踞欲望深渊的八足蛛皇妖姬，粉红情丝可将整支后宫缚入春梦。' },
  ]

  // 高难终局挑战：深渊欲望试炼（自动同步当前编队等级并随征服层数递进强化，支持自选深渊欲望词缀）
  const ABYSS_AFFIXES = [
    {
      key: 'standard',
      icon: '🕸️',
      name: '丝巢本源',
      short: '标准动态同步',
      bonusTickets: 0,
      bonusGifts: 0,
      xpMult: 1.0,
      desc: '标准终局试炼：随队伍等级动态同步战力，体验前排掩护、催情榨取与 42% 二阶锁血觉醒。',
    },
    {
      key: 'lust_mark',
      icon: '♥',
      name: '淫纹共鸣',
      short: '绯欲×1.6 · 高频榨取',
      bonusTickets: 0,
      bonusGifts: 1,
      xpMult: 1.2,
      desc: '开局绯欲至少 50% 且出手绯欲获取 ×1.6，但敌军高频施放【魅惑榨取】且催情受伤 +15%（额外 +1 催情香 & +20% 经验）。',
    },
    {
      key: 'elem_spring',
      icon: '✦',
      name: '元素春潮',
      short: '合欢反应×1.55 · 厚魔障',
      bonusTickets: 0,
      bonusGifts: 1,
      xpMult: 1.2,
      desc: '开局战技点 +1✦ 且五属性【合欢元素反应】伤害 ×1.55，但敌军未破防魔障额外减伤 14%（额外 +1 催情香 & +20% 经验）。',
    },
    {
      key: 'bare_vow',
      icon: '👗',
      name: '赤裸献祭',
      short: '全员褪衣攻+32% · 易伤+22%',
      bonusTickets: 1,
      bonusGifts: 1,
      xpMult: 1.3,
      desc: '开局全员褪衣微醺出战、攻击 +32% 且破盾爆发 +25%，但承受敌军伤害 +22%（额外 +1 契约信、+1 催情香 & +30% 经验）！',
    },
  ]

  function abyssAffixByKey(key) {
    return ABYSS_AFFIXES.find((a) => a.key === key) || ABYSS_AFFIXES[0]
  }

  const ABYSS_TRIAL_STAGE = {
    id: 99, code: 'EX-深渊', chapter: 4, chapterName: '深渊欲望试炼 · 动态等级同步', isBoss: true, isAbyssTrial: true,
    name: '【深渊蛛皇】绯梦丝巢 · 阿拉克涅', bg: 'view9.webp', foeId: 30, enemyArt: 'enemy_20_arachne_queen.webp', traitKey: 'queen',
    vanguard: { name: '深渊魅魔禁卫姬', foeId: 29, enemyArt: 'enemy_19_succubus_guard.webp', traitKey: 'aphro' },
    hp: 96000, atk: 1240, toughness: 7, weak: ['火', '光', '风', '月'],
    recLv: 17, rewardTickets: 3, xp: 560,
    desc: '随队伍战力动态同步阶位的终焉蛛皇与魅魔禁卫（含前排掩护、控盾打断、催情榨取与二阶狂暴震波）！',
    unlockNote: '动态等级同步 · 每次征服掉落：契约信 +3 · 催情绯香 +3',
  }

  // 12 关主线：循序渐进梯度（1-1 轻柔 1v1 偷袭揉捏教学 -> 小怪养成验证 -> 章节女首领三部位逐件脱衣 & 臣服调教）
  const STAGES = [
    {
      id: 1, code: '1-1', chapter: 1, chapterName: '第一章 · 星港初遇',
      name: '见习噬香小魅蛾 · 蜜露', bg: 'view1.webp', foeId: 1, enemyArt: 'enemy_01_moth.webp', stripPoseArt: 'strip_pose_moth.webp', traitKey: 'aphro',
      hp: 4100, atk: 128, toughness: 3, weak: ['风', '光', '水', '月', '火'],
      recLv: 1, rewardTickets: 3, xp: 120,
      desc: '落单迷糊的见习小魅蛾妖精，点选部位削弱防备心即可趁隙偷袭揉捏、逐件褪去她的胸衣、裙甲与长靴！',
      unlockOutfit: { heroId: 12, art: 'boudoir12.webp', title: '金蔷薇·薇薇安「法式束胸白丝」女仆闺房装' },
      unlockNote: '首通送 3 抽扩编队伍 + 馆藏女仆束胸白丝CG',
      prelude: {
        title: '星港初遇 · 迷糊见习小魅蛾',
        scene: '夜风轻拂观星露台，一只刚混进星港的见习小魅蛾妖精慌张地拍着粉翼，黑金紧身胸衣勒得鼓鼓囊囊。身旁的初始宝贝悄悄贴紧你的耳畔，教你如何一步步卸下她的防备。',
        enemyLine: '「呜、别过来！人家可是很厉害的魅蛾妖精……才不会轻易被你们欺负呢！」',
      },
    },
    {
      id: 2, code: '1-2', chapter: 1, chapterName: '第一章 · 星港初遇',
      name: '潮汐见习海妖姬', bg: 'view2.webp', foeId: 10, enemyArt: 'enemy_03_siren.webp', traitKey: 'aphro',
      vanguard: { name: '浅滩噬梦水母妖', foeId: 6, enemyArt: 'enemy_02_jelly.webp', traitKey: 'aphro' },
      hp: 5200, atk: 275, toughness: 4, weak: ['风', '光', '水', '月'],
      recLv: 2, rewardTickets: 3, xp: 145,
      desc: '双小妖协防关卡！建议先去【契约召唤】抽取第 2、3 位伙伴组队克制速推！',
      unlockOutfit: { heroId: 3, art: 'boudoir3.webp', title: '白狐·绯雪「红绡蕾丝金铃」私密装扮' },
      unlockNote: '送 3 抽 + 绯雪「红绡蕾丝金铃」CG',
      prelude: {
        title: '潮汐浅滩 · 见习海妖拦路',
        scene: '星港栈桥下暗潮轻涌，见习海妖姬带着小水母妖窥伺着岸上的美人们。招募新伙伴扩编队伍后，正是检验配合的好时机。',
        enemyLine: '「嘻嘻……只有一个人可闯不过我们姐妹的水雾阵哦♥！」',
      },
    },
    {
      id: 3, code: '1-3', chapter: 1, chapterName: '第一章 · 星港初遇', isBoss: true,
      name: '【首领】绯海傲娇女船长 · 卡琳娜', bg: 'view3.webp', foeId: 15, bossHeroId: 16, stripPoseArt: 'strip_pose_16.webp', traitKey: 'queen',
      hp: 10800, atk: 410, toughness: 4, weak: ['水', '光', '风', '火'],
      recLv: 3, rewardTickets: 6, xp: 200,
      desc: '第一章关底女首领！点选她的束胸、热裤与网袜逐件破防揉捏褪衣，注意在 2 回合倒计时前破防以免她羞怒把衣服穿回去！',
      unlockOutfit: { heroId: 16, art: 'boudoir16.webp', title: '怒涛·卡琳娜「微醺船长室皮束衣」私密装扮' },
      unlockVideo: { key: 'v1', file: 'story0.mp4', heroId: 1, title: '《星夜初契 · 露台解纱》实机剧情短片', caption: '首章告捷的星夜露台，紫弦卸下弓弦贴入你怀中，夜风吹开颈后暗扣……' },
      unlockNote: '解锁卡琳娜船长室CG + 视频《星夜初契》',
      prelude: {
        title: '甲板决战 · 嘴硬心软的红发女船长',
        scene: '月光下的旗舰甲板上，红发女船长·卡琳娜单手叉腰拦在舱门前，紧身皮束衣将傲人双峰挤出惊心动魄的弧度，眼神凶巴巴却透着一丝慌乱。',
        enemyLine: '「喂！哪来的小鬼敢登老娘的旗舰？有本事赢过老娘，这间船长室连人带床都归你！」',
      },
      surrender: {
        title: '船长室臣服 · 傲娇女海盗的愿赌服输',
        scene: '威风凛凛的红发船长外套与皮热裤已被逐件剥落，卡琳娜只剩微湿的绯红蕾丝内衣跌坐在航海大床上，羞愤地偏过头去，耳根红得快要滴血。',
        bossQuote: '「啧……愿、愿赌服输！既然把老娘的衣服都扒光了……今晚不准看别的女人，船长室归你掌舵了♥！」',
        choices: [
          ['摘下她的船长帽将傲娇女海盗按入大床', '「唔嗯♥ 别摸腰窝那里……老娘认输还不行吗，轻、轻一点啊混蛋♥！」'],
          ['顺着发烫的锁骨吻向起伏剧烈的蕾丝胸口', '「哈啊♥ 平日统率整支舰队的女船长，居然在你手里抖成这样……今晚随你处置了♥」'],
        ],
      },
    },
    {
      id: 4, code: '2-1', chapter: 2, chapterName: '第二章 · 绯雾私汤',
      name: '紫月窥视魔眼妖', bg: 'view4.webp', foeId: 20, enemyArt: 'enemy_07_gazer.webp', traitKey: 'aphro',
      vanguard: { name: '绯雾催情花妖姬', foeId: 14, enemyArt: 'enemy_06_flower_nymph.webp', traitKey: 'aphro' },
      hp: 17500, atk: 650, toughness: 5, weak: ['风', '光', '水'],
      recLv: 4, rewardTickets: 2, xp: 200,
      desc: '潜伏在温泉粉雾中的禁忌魔眼与催情花妖姬，获胜解锁砂海舞娘·莎乐美波斯软毯闺房装！',
      unlockOutfit: { heroId: 13, art: 'boudoir13.webp', title: '幻纱·莎乐美「金鳞红纱卸面」私密装扮' },
      unlockNote: '解锁服装 CG：莎乐美「金鳞红纱卸面」',
      prelude: {
        title: '绯雾温泉 · 偷窥魔眼与花妖',
        scene: '刚踏入第二章的露天温泉回廊，催情花妖姬吐出的淡粉水雾便将女伴们的衣衫浸得半透。雾气深处浮现出贪婪眨动的紫月魔眼，令众女羞愤交加。',
        enemyLine: '「嗡——多么曼妙滚烫的湿身曲线……在花粉与迷雾中彻底卸下羞耻沉沦吧♥」',
      },
    },
    {
      id: 5, code: '2-2', chapter: 2, chapterName: '第二章 · 绯雾私汤',
      name: '失控圣铠处刑者', bg: 'view5.webp', foeId: 25, enemyArt: 'enemy_09_armor_lord.webp', traitKey: 'armor',
      vanguard: { name: '断剑秘银魔甲卫', foeId: 18, enemyArt: 'enemy_08_knight_guard.webp', traitKey: 'armor' },
      hp: 21000, atk: 720, toughness: 5, weak: ['水', '火', '月'],
      recLv: 5, rewardTickets: 3, xp: 230,
      desc: '重铠铁壁双卫编队！用弱点破盾战技轰碎重甲可造成高额破防崩解并触发姐妹双飞追击！',
      unlockOutfit: { heroId: 2, art: 'boudoir2.webp', title: '碧海·璃歌「烛光湿身微纱」私密装扮' },
      unlockNote: '解锁服装 CG：璃歌「烛光湿身微纱」',
      prelude: {
        title: '私汤内苑 · 黑金重铠拦路',
        scene: '通往私汤核心泉眼的石阶被高大的失控圣铠处刑者与秘银魔甲卫封死。身旁的{lead}轻掩被热气熏湿的衣襟，柔声请你先借战前调情赐予力量再一举破甲。',
        enemyLine: '「擅闯禁泉者……唯有被黑金魔铠碾碎护盾、剥尽衣甲一途！」',
      },
    },
    {
      id: 6, code: '2-3', chapter: 2, chapterName: '第二章 · 绯雾私汤', isBoss: true,
      name: '【首领】冰泉妖巫 · 雪乃魅影', bg: 'view6.webp', foeId: 10, bossHeroId: 14, stripPoseArt: 'strip_pose_14.webp', traitKey: 'queen',
      vanguard: { name: '寒泉护法冰晶狼', foeId: 8, enemyArt: 'enemy_10_frost_wolf.webp', traitKey: 'fury' },
      hp: 26800, atk: 810, toughness: 6, weak: ['火', '风', '月'],
      recLv: 6, rewardTickets: 5, xp: 280, giftHero: 14,
      desc: '被绯雾侵蚀心智的雪巫女首领！破盾即刻令其白羽织滑落显露冰蓝蕾丝，获胜结契 SSR 雪乃！',
      unlockOutfit: { heroId: 14, art: 'boudoir14.webp', title: '霜华·雪乃「雪夜私汤冰蓝蕾丝」闺房装扮' },
      unlockVideo: { key: 'v2', file: 'after2.mp4', heroId: 2, title: '《潮汐私汤 · 湿身共浴》动态剧情视频', caption: '热气氤氲的私汤池畔，湿透的珍珠白纱紧贴酥胸，璃歌与雪乃羞红着脸牵住你的手指……' },
      unlockNote: '结契雪乃 + 雪乃冰蓝蕾丝CG + 视频《潮汐私汤》',
      prelude: {
        title: '绯雾私汤 · 破戒雪巫女',
        scene: '热气氤氲的露天雪泉中，银发雪巫女·雪乃被绯色魅雾缠绕全身，半湿的白羽织贴在起伏的酥胸上，眼神迷离而滚烫。',
        enemyLine: '「哈啊……身体好热……若不能用团长的体温替雪乃解开魅咒，巫女就要彻底失控了……」',
      },
      surrender: {
        title: '私汤臣服 · 冰蓝蕾丝的誓约',
        scene: '魅咒碎裂的瞬间，雪乃浑身脱力跌坐在温泉木阶上，湿透的白羽织彻底滑落腰间，露出冰蓝色蕾丝内衣与白丝吊带袜。',
        bossQuote: '「唔嗯……被团长当众打到羽织都滑下来了……既然看光了巫女破戒的身子，今晚就在私汤里负责到底吧♥」',
        choices: [
          ['替她解开湿透的腰带拥入怀中', '「呀啊♥ 团长的手心比温泉水还要烫……雪乃连指尖都软得抬不起来了……」'],
          ['轻抚白丝吊带边缘印下契约之吻', '「呜……那里最怕痒了……从今往后，雪乃的冰泉与身子都只属于团长一人♥」'],
        ],
      },
    },
    {
      id: 7, code: '3-1', chapter: 3, chapterName: '第三章 · 红绡魔堡',
      name: '红绡催情蝶妖姬', bg: 'view7.webp', foeId: 5, enemyArt: 'enemy_12_butterfly_dryad.webp', traitKey: 'aphro',
      vanguard: { name: '催情毒粉夜蛾姬', foeId: 4, enemyArt: 'enemy_11_velvet_moth.webp', traitKey: 'aphro' },
      hp: 31500, atk: 890, toughness: 6, weak: ['水', '光', '月'],
      recLv: 8, rewardTickets: 3, xp: 300,
      desc: '散布催情花粉的古堡红蝶妖姬与夜蛾小恶魔，获胜解锁彼岸大花魁·椿半褪和服绯红束衣 CG！',
      unlockOutfit: { heroId: 15, art: 'boudoir15.webp', title: '冥蝶·椿「红绡半褪绯红束衣」花魁闺房装' },
      unlockNote: '解锁服装 CG：大花魁·椿「红绡半褪束衣」',
      prelude: {
        title: '红绡门廊 · 蝶妖姬诱惑',
        scene: '踏入红绡魔堡的前庭，身缠荆棘红纱的蝶妖姬与夜蛾姬扑扇着催情磷粉迎面袭来。空气里满是令人心跳失控的甜香，女伴们纷纷靠紧你滚烫的胸膛。',
        enemyLine: '「嘻嘻……吸一口本宫的红绡花粉，连最贞洁的圣女也会浑身发软躺下来求欢哦♥～」',
      },
    },
    {
      id: 8, code: '3-2', chapter: 3, chapterName: '第三章 · 红绡魔堡',
      name: '暗夜血铠审判者', bg: 'view8.webp', foeId: 25, enemyArt: 'enemy_14_inquisitor.webp', traitKey: 'armor',
      vanguard: { name: '蔷薇铁处女魔像', foeId: 22, enemyArt: 'enemy_13_rose_golem.webp', traitKey: 'armor' },
      hp: 36800, atk: 980, toughness: 6, weak: ['月', '火', '风'],
      recLv: 9, rewardTickets: 3, xp: 340,
      desc: '镇守古堡长廊的血铠死骑与蔷薇铁处女魔偶，开启护盾并击破重甲可打出爆发连携。',
      unlockOutfit: { heroId: 1, art: 'boudoir1.webp', title: '月影·紫弦「裸背蕾丝晚礼」私密装扮' },
      unlockNote: '解锁服装 CG：紫弦「裸背蕾丝晚礼」',
      prelude: {
        title: '烛影长廊 · 血铠与蔷薇魔偶',
        scene: '血月女伯爵寝殿外，暗夜血铠审判者与镶满血蔷薇的铁处女魔偶横刃拦路。领队{lead}悄悄贴近你的胸膛，示意借战前亲密调情先一步点燃全队绯欲。',
        enemyLine: '「止步！女伯爵的红丝绒寝殿，岂容尔等凡人长驱直入！」',
      },
    },
    {
      id: 9, code: '3-3', chapter: 3, chapterName: '第三章 · 红绡魔堡', isBoss: true,
      name: '【首领】血月盛宴 · 瑟琳娜伯爵', bg: 'view9.webp', foeId: 30, bossHeroId: 10, stripPoseArt: 'strip_pose_10.webp', traitKey: 'queen',
      vanguard: { name: '猩红夜蝠魅魔侍', foeId: 19, enemyArt: 'enemy_15_vamp_bat.webp', traitKey: 'aphro' },
      hp: 45500, atk: 1085, toughness: 6, weak: ['光', '水', '月'],
      recLv: 11, rewardTickets: 6, xp: 420,
      desc: 'UR 血月伯爵夫人亲自迎战！击破护盾可令女伯爵现场战损褪衣显露红酒蕾丝真容！',
      unlockOutfit: { heroId: 10, art: 'boudoir10.webp', title: '血月·瑟琳娜「红酒蕾丝吊带」UR 闺房装扮' },
      unlockVideo: { key: 'v3', file: 'after3.mp4', heroId: 10, title: '《血月红烛 · 伯爵初拥》动态剧情视频', caption: '古堡红烛摇曳，血月女伯爵·瑟琳娜滑落高开叉红丝绒礼裙，沾着红酒的锁骨与滚烫呼吸贴上你的颈侧……' },
      unlockNote: '解锁瑟琳娜 UR 闺房装 + 视频《血月红烛》',
      prelude: {
        title: '血月晚宴 · 绯红女伯爵的挑衅',
        scene: '古堡烛光映照着漫天红纱，高傲的 UR 绯红伯爵夫人·瑟琳娜轻晃高脚杯，猩红酒液顺着白皙锁骨滑入深邃乳沟。',
        enemyLine: '「呵呵，带着一群美人闯进本夫人的寝堡？赢了本夫人，连这具身子带整座酒窖都归你享用♥」',
      },
      surrender: {
        title: '古堡调教 · 伯爵夫人的红酒初拥',
        scene: '高脚杯摔碎在绒毯上，瑟琳娜被击溃防线仰倒在红丝绒长榻间，礼服滑落只剩紧裹丰腴曲线的酒红蕾丝束衣与黑丝吊带。',
        bossQuote: '「嘶……红酒洒满胸口了……不愧是能征服本夫人的男人，过来，亲自替本夫人把胸前的酒痕舔干净♥」',
        choices: [
          ['扣住她的手腕俯身品尝锁骨酒痕', '「唔嗯♥ 呼吸这么烫……高傲的血月伯爵，今晚甘愿做团长怀里的小母猫了……」'],
          ['顺着黑丝腿环抚上丰腴腰肢', '「哈啊……腿都给你揉软了……快拉上帷幕，今晚不把你榨干不准离开古堡♥」'],
        ],
      },
    },
    {
      id: 10, code: '4-1', chapter: 4, chapterName: '第四章 · 绯夜王座',
      name: '黑曜烬火孽龙皇', bg: 'view8.webp', foeId: 30, enemyArt: 'enemy_17_obsidian_dragon.webp', traitKey: 'fury',
      vanguard: { name: '熔岩龙鳞黑骑士', foeId: 27, enemyArt: 'enemy_16_dragon_guard.webp', traitKey: 'armor' },
      hp: 52000, atk: 1160, toughness: 6, weak: ['水', '月', '光'],
      recLv: 12, rewardTickets: 4, xp: 450,
      desc: '盘踞王座黑阶的远古黑曜魔龙与龙鳞黑骑士，获胜解锁赤龙女王·焰姬黑金蕾丝龙榻装与侍寝短片！',
      unlockOutfit: { heroId: 4, art: 'boudoir4.webp', title: '赤龙·焰姬「龙榻黑金蕾丝」UR 闺房装扮' },
      unlockVideo: { key: 'v6', file: 'story2.mp4', heroId: 4, title: '《龙榻炽焰 · 女王彻夜赐宠》动态剧情视频', caption: '王座黑阶平息，赤龙女王卸下金冠斜倚龙榻，黑丝长腿勾住你的腰际宣示彻夜占有……' },
      unlockNote: '解锁焰姬 UR 闺房装 + 视频《龙榻炽焰》',
      prelude: {
        title: '王座黑阶 · 黑曜魔龙咆哮',
        scene: '迈上第四章绯夜王座的熔岩黑阶，遮天蔽日的黑曜烬火孽龙皇携熔岩龙鳞骑士喷吐烈焰。{lead}握紧你的手掌按在自己滚烫的锁骨下，战意与春情一同沸腾。',
        enemyLine: '「吼嗷——胆敢觊觎深渊王座的凡人，在黑曜龙炎下化作灰烬吧！」',
      },
    },
    {
      id: 11, code: '4-2', chapter: 4, chapterName: '第四章 · 绯夜王座', isBoss: true,
      name: '【首领】失乐园折翼 · 米迦勒', bg: 'view7.webp', foeId: 25, bossHeroId: 11, stripPoseArt: 'strip_pose_11.webp', traitKey: 'queen',
      vanguard: { name: '失乐园堕羽女武神', foeId: 24, enemyArt: 'enemy_18_fallen_valkyrie.webp', traitKey: 'fury' },
      hp: 63000, atk: 1280, toughness: 7, weak: ['月', '火', '风'],
      recLv: 14, rewardTickets: 5, xp: 520,
      desc: '圣洁与情欲交织的六翼炽天使首领与黑翼堕羽女武神，击溃护盾见证天使纯白婚纱破戒沉沦！',
      unlockOutfit: { heroId: 11, art: 'boudoir11.webp', title: '堕天·米迦勒「纯白破戒婚纱」UR 闺房装扮' },
      unlockVideo: { key: 'v4', file: 'story1.mp4', heroId: 11, title: '《神殿圣咏 · 破戒良宵》动态剧情视频', caption: '圣殿帷幕落下，褪去庄严圣衣的炽天使·米迦勒与皇家女仆长在月光下向你敞开怀抱……' },
      unlockNote: '解锁米迦勒 UR 闺房装 + 视频《神殿圣咏》',
      prelude: {
        title: '失乐园圣殿 · 六翼炽天使的颤栗',
        scene: '纯白圣殿弥漫着催情绯香，六翼炽天使·米迦勒身旁护卫着黑翼堕羽女武神，头顶金色光环微歪，拼命掩住发烫的胸口。',
        enemyLine: '「不、不要再靠近了……再闻到团长身上的气息，米迦勒真的要背叛神明堕落了……」',
      },
      surrender: {
        title: '圣翼沉沦 · 纯白花嫁的破戒侍奉',
        scene: '金色光环斜落在羽枕旁，米迦勒褪去庄严圣铠，只着纯白透明蕾丝花嫁束胸与白丝吊带袜，羞怯地向你张开洁白双翼。',
        bossQuote: '「啊……神明已经闭上眼了……团长，请抱紧米迦勒，教教堕落的天使什么叫极乐人间吧♥」',
        choices: [
          ['轻吻微歪的天使光环与滚烫耳垂', '「呀啊♥ 连翅膀根部都麻掉了……只要是团长的命令，米迦勒什么羞人的姿势都愿意学……」'],
          ['将她压入洁白羽翼深处彻夜疼爱', '「唔嗯♥ 好满、好烫……失乐园的夜晚，请一直留在米迦勒身体里不要离开♥」'],
        ],
      },
    },
    {
      id: 12, code: '4-3', chapter: 4, chapterName: '第四章 · 绯夜王座', isBoss: true,
      name: '【终章首领】深渊魅魔夜皇 · 莉莉丝', bg: 'view9.webp', foeId: 30, bossHeroId: 9, stripPoseArt: 'strip_pose_9.webp', traitKey: 'queen',
      vanguard: { name: '深渊魅魔禁卫姬', foeId: 29, enemyArt: 'enemy_19_succubus_guard.webp', traitKey: 'aphro' },
      hp: 78000, atk: 1410, toughness: 7, weak: ['光', '火', '风', '水'],
      recLv: 16, rewardTickets: 10, xp: 680,
      desc: '统御深渊魅魔与孽龙的终章女皇！击破她的防线令魅魔夜皇褪衣臣服、彻夜侍寝！',
      unlockOutfit: { heroId: 9, art: 'boudoir9.webp', title: '魅夜·莉莉丝「深渊魅紫束衣」UR 闺房装扮' },
      unlockVideo: { key: 'v5', file: 'after1.mp4', heroId: 9, title: '《绯月王座 · 群芳侍寝》终章庆典视频', caption: '深渊裂隙平息，魅魔夜皇·莉莉丝携群芳齐聚绯月寝宫，漫长而滚烫的庆功良宵才刚刚揭幕……' },
      unlockNote: '解锁莉莉丝 UR 闺房装 + 终章十连与侍寝视频',
      prelude: {
        title: '绯夜王座 · 深渊魅魔夜皇终战',
        scene: '深渊王座之上，魅魔夜皇·莉莉丝翘着黑丝长腿俯瞰众生，心形魔尾挑逗地勾过你的下巴，眼底满是贪婪而火热的春意。',
        enemyLine: '「终于杀到本皇寝宫了？拿出你的真本事——要么被本皇榨干精气，要么把本皇按在王座上彻底征服♥！」',
      },
      surrender: {
        title: '夜皇臣服 · 深渊王座的彻夜骑乘',
        scene: '不可一世的魅魔夜皇此刻双颊绯红、香汗淋漓地瘫软在紫丝绒王座上，半透紫黑蕾丝束衣难掩傲人双峰，魔尾乖巧地缠紧你的手腕。',
        bossQuote: '「哈啊……居然把魅魔夜皇顶到腿软求饶……从今往后，本皇连同二十群芳的后宫王座，全都归主人一人享用了♥」',
        choices: [
          ['握住敏感的心形魔尾宣示主权', '「唔嗯♥ 别捏尾巴尖啦！本皇认输就是了……今晚换本皇亲自骑乘侍奉主人到天亮♥」'],
          ['召集群芳共赴绯月寝宫终章庆典', '「呵呵，姐妹们早就洗干净在寝宫等急了呢……主人今晚可别想睡一秒钟哦♥！」'],
        ],
      },
    },
  ]

  function heroById(id) {
    return ROSTER.find((h) => h.id === Number(id)) || null
  }
  function stageById(id) {
    return STAGES.find((s) => s.id === Number(id)) || STAGES[0]
  }
  function surrenderStageForHero(heroId) {
    return STAGES.find((s) => s.bossHeroId === Number(heroId) && s.surrender) || null
  }

  // 全 20 位角色专属「闺房夜话 / 侍寝小剧场」双选互动事件（首次完成奖励好感 +4 与经验 +60）
  const HERO_TRYSTS = {
    1: {
      title: '观星露台 · 裸背紫纱的系带',
      bg: 'view1.webp',
      scene: '夜风拂过星港露台的纱幔，紫弦背对着你坐在软榻边，主动将裸背晚礼那根纤细的丝绒系带递到你指尖，耳根红透。',
      leadQuote: '「系带交到团长手里了……今晚不用看星轨，你想从肩膀亲下来，还是先解开白丝腿环♥？」',
      choices: [
        ['抽开裸背丝带贴紧她滚烫脊背轻吻', '「哈啊♥ 紫纱全滑到腰上了……被团长从背后抱得这么紧，紫弦连脚趾都蜷起来了♥」'],
        ['将她抱上观星软榻摩挲白丝吊带', '「唔嗯♥ 那里一碰就湿透了……今夜整片星空的月光，都照着紫弦为你绽放的身子♥」'],
      ],
    },
    2: {
      title: '烛光私汤 · 潮汐祭司的湿纱破戒',
      bg: 'view6.webp',
      scene: '私汤池畔烛影摇晃，璃歌仅披一层湿透贴肤的珍珠微纱浮出水面，饱满雪腻的曲线在水波与烛火间一览无余。',
      leadQuote: '「圣泉水温刚刚好……团长快下来抱紧我，祭司今晚不想念祷词，只想听你在耳边喘息♥」',
      choices: [
        ['揽住湿滑纤腰隔着透明白纱深吻', '「呀啊♥ 珍珠胸扣都被你吻开了……泉水荡得好厉害，璃歌快融化在团长怀里了♥」'],
        ['握住她水中修长玉腿贴身纠缠', '「呜嗯♥ 水声和人家的娇喘混在一起好羞人……别停，把祭司彻底灌满吧♥」'],
      ],
    },
    3: {
      title: '红绡金铃 · 九尾灵狐的讨赏夜',
      bg: 'view3.webp',
      scene: '绯雪褪去巫女外褂跪坐在红绒被褥间，绯红蕾丝胸衣与腰窝金铃随着毛茸茸的九尾轻轻摇晃，湿润眼眸满是期待。',
      leadQuote: '「摇铃摇铃～团长白天答应过打赢就好好疼爱狐狸的，先揉耳朵还是先摸尾巴根呀♥？」',
      choices: [
        ['捏住敏感狐耳顺着红蕾丝胸衣揉下', '「喵呜♥ 耳朵和胸口一起被欺负太犯规啦！狐狸浑身软得只能趴在团长胸口喘气了♥」'],
        ['拉紧手腕红线轻拢最敏感的尾巴根', '「呀啊♥ 金铃响个不停……尾巴全都缠紧团长的腰了，今晚不喂饱狐狸不准睡♥！」'],
      ],
    },
    4: {
      title: '黑金龙榻 · 赤龙女王的彻夜索取',
      bg: 'view8.webp',
      scene: '寝宫龙烛燃起暖香，赤龙女王·焰姬卸下王冠斜倚黑金龙榻，黑丝长腿高傲而又诱人地勾住你的腰带往怀里一拉。',
      leadQuote: '「磨蹭什么？白日替你焚尽敌阵，入夜还不快上龙榻，亲自灭火侍奉本王♥！」',
      choices: [
        ['欺身压下吻住女王滚烫的锁骨与双峰', '「唔……胆子肥了敢把本王按在枕上亲……哈啊♥ 不准停，再用力一点讨好本王♥！」'],
        ['顺着黑丝吊带褪下金链宣示占有', '「嘶♥ 连龙尾都给你揉得发软了……记住今晚的温度，本王这辈子只准你一人上榻♥」'],
      ],
    },
    5: {
      title: '红雾纱帐 · 绯焰女帝的贴身脱衣舞',
      bg: 'view7.webp',
      scene: '绛雪在寝阁点起绯红熏香，赤红吊带长裙随旋转舞步滑落半边香肩，火羽折扇轻挑起你的下巴。',
      leadQuote: '「说好只跳给团长一人看的艳舞……现在裙扣就在你手边，要亲手剥开吗♥？」',
      choices: [
        ['扣住她旋转的细腰一把扯落红裙暗扣', '「嗯哼♥ 这么急色呀……绛雪整具滚烫的身子都贴上来了，今晚陪我烧到天亮吧♥」'],
        ['夺过火羽折扇轻刷她吊带黑丝大腿内侧', '「呀啊♥ 羽毛蹭得那里好痒好麻……女帝认输了，快抱我去床上灭灭火♥」'],
      ],
    },
    6: {
      title: '魔镜倒影 · 月影魔女的羞耻试炼',
      bg: 'view4.webp',
      scene: '瑶光将等身紫晶魔镜移至床榻正前方，半透紫纱睡裙下的白丝长腿盘上你的膝头，镜中映出两人交叠的绯红身影。',
      leadQuote: '「团长看魔镜里……瑶光光是坐在你腿上，胸口就已经烫得起伏成这样了呢♥」',
      choices: [
        ['扶着她的腰让她在魔镜前直视自己娇态', '「哈啊♥ 镜子里的表情太淫荡了……不敢看了啦，团长快堵住瑶光的嘴♥！」'],
        ['掀开半透紫纱抚弄白丝包裹的丰润腿根', '「呜嗯♥ 魔女的魔力全化成水了……今晚随便团长怎么摆弄都依你♥」'],
      ],
    },
    7: {
      title: '暗夜卸刃 · 翡翠影刃的贴身缠绵',
      bg: 'view2.webp',
      scene: '平日冷冽敏捷的刺客夜莺卸下双匕，紧身黑丝皮束衣勾勒出惊心动魄的腰臀弧度，悄无声息地钻进你的被窝。',
      leadQuote: '「今晚没有潜行任务……大腿上的战术皮带勒了一整天，团长帮我解开揉一揉好不好♥？」',
      choices: [
        ['一寸寸解开大腿皮带轻吻微红勒痕', '「唔嗯♥ 团长的嘴唇好热……平日再冷静的影刃，被你这么亲也彻底失守了♥」'],
        ['拉开紧身束衣将她整个人锁入怀中', '「哈啊……心跳快得藏不住了……今晚不做影子，只做团长怀里最乖的女人♥」'],
      ],
    },
    8: {
      title: '卸甲献身 · 圣光女骑士的破戒誓言',
      bg: 'view5.webp',
      scene: '沉重的秘银胸甲整齐摆在墙角，女骑士艾琳只穿着薄如蝉翼的纯白丝绸衬裙与白丝长袜，红着脸单膝跪在榻前。',
      leadQuote: '「白日用盾牌守护团长，夜晚……请团长尽情享用女骑士毫无防备的身躯吧♥」',
      choices: [
        ['托起她的下巴将端庄女骑士拉上软榻', '「啊♥ 衬裙被扯开了……在团长身下发抖的滋味，比任何圣光洗礼都要销魂♥」'],
        ['轻抚纯白丝袜包裹的紧致双腿', '「唔嗯……骑士团的戒律全忘光了……今晚艾琳只想为团长一人娇喘到天明♥」'],
      ],
    },
    9: {
      title: '魅魔夜宴 · 深渊夜皇的贪欢索求',
      bg: 'view9.webp',
      scene: '入夜后的寝宫被魅紫烛火笼罩，莉莉丝换上深渊魅紫蕾丝束衣跨坐在你腰间，心形魔尾一圈圈缠紧你的手腕。',
      leadQuote: '「白天那点战斗哪够喂饱魅魔呀……今晚主人不把本皇喂到哭出来，可不准合眼哦♥」',
      choices: [
        ['反客为主翻身将魅魔夜皇压入丝绒深处', '「呀啊♥ 好凶好喜欢！连魅魔都被主人顶得浑身痉挛了……再深一点赐予我♥！」'],
        ['揉捏敏感魔尾根部同时吻遍傲人雪峰', '「哈啊♥ 尾巴根不能那样揉啦……本皇彻底化成水了，整晚都任凭主人采补♥」'],
      ],
    },
    10: {
      title: '红酒私酿 · 伯爵夫人的微醺交杯',
      bg: 'view9.webp',
      scene: '瑟琳娜身着红酒蕾丝吊带斜卧在壁炉绒毯上，含了一口微温的陈年红酒，媚眼如丝地勾住你的领口凑近唇边。',
      leadQuote: '「这杯催情私酿，本夫人亲自嘴对嘴喂你……喝干之后，该怎么报答不用我教你吧♥？」',
      choices: [
        ['仰头深吻饮尽红酒并顺势解开酒红束衣', '「唔嗯♥ 酒液流到胸口了……快用舌尖替本夫人舔干净，今晚我们不醉不休♥」'],
        ['握住黑丝脚踝将高傲伯爵拥入深怀', '「哈啊……明明本夫人才是古堡主人，怎么每次都在你怀里叫得这么浪荡♥」'],
      ],
    },
    11: {
      title: '纯白羽巢 · 炽天使的蜜月初夜',
      bg: 'view7.webp',
      scene: '六片雪白羽翼在床榻上围成温暖私密的羽巢，米迦勒穿着纯白透明破戒婚纱，羞得用翅膀半遮住滚烫绯红的脸庞。',
      leadQuote: '「这套花嫁蕾丝太羞人了……团长，快钻进羽翼里来抱紧米迦勒好不好♥？」',
      choices: [
        ['拨开纯白羽翼亲吻颤抖的蕾丝酥胸', '「呀啊♥ 翅膀根部都酥麻得张开了……能为团长堕落成新娘，是米迦勒最幸福的神迹♥」'],
        ['十指相扣将她拥入羽巢深处温柔缠绵', '「唔嗯♥ 全身都被团长填得满满的……请一辈子把米迦勒锁在你的怀抱里♥」'],
      ],
    },
    12: {
      title: '摇铃传召 · 皇家女仆长的深夜侍奉',
      bg: 'view1.webp',
      scene: '午夜银铃轻响，薇薇安脱去外层长裙，仅着法式束胸蕾丝围裙与白丝吊带推门而入，端着温热红茶跪坐在你腿间。',
      leadQuote: '「主人深夜摇铃，是要品尝安神红茶……还是要直接品尝女仆长为您暖好的身子呢♥？」',
      choices: [
        ['放下茶盏解开她背后蝴蝶结围裙系带', '「呀♥ 只剩贴身蕾丝了……主人请随意享用，女仆长今晚的职责就是让您尽兴到天亮♥」'],
        ['挑起她白丝腿环命令她坐上膝头侍奉', '「唔嗯♥ 有失体统的姿势却烫得停不下来……请主人狠狠宠爱薇薇安吧♥」'],
      ],
    },
    13: {
      title: '波斯软毯 · 砂海舞姬的卸面欢愉',
      bg: 'view4.webp',
      scene: '金铃叮当落地，莎乐美摘下神秘面纱躺倒在厚实的波斯绒毯上，金鳞红纱下的蜜色肌肤泛着诱人的香汗光泽。',
      leadQuote: '「七层面纱都替团长揭开啦……摸摸看，莎乐美的腰肢是不是比丝绸还要软♥？」',
      choices: [
        ['顺着镶钻肚脐一路向上吻开金鳞胸衣', '「哈啊♥ 腰链都在跟着发抖……团长再亲重一点，舞姬整个人都烧起来了♥！」'],
        ['握住她缀满金铃的脚踝拉入怀中深宠', '「唔嗯♥ 金铃响成一片了啦……今晚就在软毯上跳一整夜只属于你的床第之舞♥」'],
      ],
    },
    14: {
      title: '雪夜暖帐 · 冰泉巫女的融雪温存',
      bg: 'view6.webp',
      scene: '窗外细雪纷飞，暖阁内雪乃半披着白羽织缩在你怀中，冰蓝色蕾丝内衣被两人的体温烘得滚烫湿润。',
      leadQuote: '「以前雪乃最怕冷了……可一贴着团长的胸膛，连骨头缝里都热得直冒汗呢♥」',
      choices: [
        ['褪去半湿白羽织将冰肌玉骨揉入掌心', '「呀啊♥ 冰蓝蕾丝都被揉湿了……雪乃的身子已经记住团长的形状了♥」'],
        ['拉过锦被盖住两人贴耳低语厮磨', '「呜嗯……被窝里全是团长滚烫的气息……今晚巫女绝不放你离开半步♥」'],
      ],
    },
    15: {
      title: '红绡熏香 · 彼岸大花魁的销魂膝枕',
      bg: 'view7.webp',
      scene: '红烛高烧，大花魁·椿慵懒地褪下半边黑金和服，绯红蕾丝束衣托起惊人弧度，拍了拍丰腴雪白的大腿邀你入怀。',
      leadQuote: '「烟管里的催情香正好燃到最浓时……冤家，快躺下来让姐姐好好疼你♥」',
      choices: [
        ['埋首花魁温软胸怀抽去她发间玉簪', '「呼啊♥ 青丝全散在枕上了……冤家这么会撩拨，奴家今晚可要被你折腾散架了♥」'],
        ['握住她涂着丹蔻的柔夷压入红绡锦帐', '「嗯啊♥ 不愧是奴家倾心的男人……春宵苦短，尽情在椿身上留满你的印记吧♥」'],
      ],
    },
    16: {
      title: '微醺船长室 · 绯海女霸主的交杯赌约',
      bg: 'view2.webp',
      scene: '海浪轻拍舷窗，豪爽的女船长卡琳娜喝得双颊绯红，索性解开紧身皮束衣铜扣扔掉船长帽，跨步坐到你腿上。',
      leadQuote: '「愿赌服输！今晚这间船长室由你掌舵——敢不敢把老娘征服到下不了床♥？」',
      choices: [
        ['揽住她结实火辣的腰肢直接按倒在航海大床', '「嘶♥ 好大的力气！哈啊……统领绯海的女船长，今晚心甘情愿做你的俘虏了♥！」'],
        ['扯开皮束衣系带狠狠亲吻起伏傲人的双峰', '「唔嗯♥ 比烈朗姆酒还要够劲……再来！今晚谁先求饶谁就听对方一辈子♥」'],
      ],
    },
    17: {
      title: '卸下面具 · 假面女密探的贴身审讯',
      bg: 'view8.webp',
      scene: '罗莎摘下蕾丝眼罩，卡在胸口深沟处的黑色紧身衣拉链半开半合，双手主动背到身后向你展示毫无防备的曲线。',
      leadQuote: '「密探落进团长手里了……要先把拉链拉到底搜身，还是用蕾丝丝带拷问我呢♥？」',
      choices: [
        ['将胸前紧身拉链一路拉到底彻底搜身', '「呀啊♥ 全露出来了……团长的手掌贴上来审讯的话，罗莎什么秘密都招了♥」'],
        ['用蕾丝眼罩轻缚她皓腕压在榻间深吻', '「唔嗯♥ 越是被团长束缚，身子就越烫得发疯……请一辈子把罗莎锁在身边吧♥」'],
      ],
    },
    18: {
      title: '呼噜猫窝 · 金铃猫舞娘的发情撒娇',
      bg: 'view3.webp',
      scene: '琥珀摇着颈间金铃四肢着地爬上你的床铺，金色薄纱下的柔软小肚皮毫无保留地翻向你，喉咙里发出甜腻呼噜声。',
      leadQuote: '「喵呜～今晚的琥珀浑身发烫直打呼噜，团长不揉遍全身的话猫娘可睡不着喵♥！」',
      choices: [
        ['挠弄金铃下巴一路揉向软绵绵的胸口与肚皮', '「喵啊♥ 那里好舒服好麻喵！琥珀连爪子都软成棉花啦，快抱紧人家喵♥！」'],
        ['握住乱晃的猫尾将甜腻猫娘搂入怀里深宠', '「呜喵♥ 尾巴根被捏住啦……今晚琥珀就蜷在团长怀里当一整晚专属小母猫♥」'],
      ],
    },
    19: {
      title: '星盘宿命 · 幻镜占星师的真空星纱',
      bg: 'view1.webp',
      scene: '星象仪投下璀璨银河，露娜披着高开叉半透星纱款款走近，真如白日所言，星纱之下寸缕未着、玉体生香。',
      leadQuote: '「星盘早就预示了今夜的交合之兆……团长，亲手掀开这层星纱应验宿命吧♥」',
      choices: [
        ['掀开高开叉星纱将寸缕未着的玉体拥入怀中', '「呀啊♥ 肌肤相贴的瞬间像星河炸开一样烫……露娜整个人都属于团长了♥」'],
        ['在璀璨星影下吻遍她轻颤的敏感腰窝', '「唔嗯♥ 占卜从没算到会舒服到连声音都发不出来……请抱紧露娜直到黎明吧♥」'],
      ],
    },
    20: {
      title: '偷心失手 · 丝巾怪盗娘的床头束缚',
      bg: 'view8.webp',
      scene: '深夜潜入你寝室偷香的怪盗克洛伊被你当场擒获，燕尾马甲扣子松开露出黑丝蕾丝内衬，她笑着递出绯红丝巾。',
      leadQuote: '「哎呀，怪盗失手被团长抓获啦～要用这条丝巾把人家绑在床头惩罚一整晚吗♥？」',
      choices: [
        ['接过绯红丝巾轻缚皓腕展开彻夜贴身惩罚', '「唔嗯♥ 明明是被团长惩罚，心跳却快得要炸开了……今晚连怪盗的心也归你了♥」'],
        ['解开燕尾束腰马甲抚遍黑丝包裹的曼妙长腿', '「哈啊♥ 团长的手法比怪盗还会偷心……别停，把克洛伊彻底占有吧♥！」'],
      ],
    },
  }

  function trystForHero(heroId) {
    return HERO_TRYSTS[Number(heroId)] || null
  }

  // 每位角色在达到三阶好感(♥20)或通关对应首领后，均可鉴赏专属侍寝动态视频节点
  function videoStageForHero(heroId) {
    const direct = STAGES.find((s) => s.unlockVideo?.heroId === heroId)
    if (direct) return direct
    const map = {
      3: 9, 4: 10, 9: 12, 10: 9, 11: 11, 12: 11, 13: 9, 14: 6, 15: 9,
      16: 3, 17: 3, 18: 9, 19: 6, 20: 12, 5: 10, 6: 3, 7: 9, 8: 11,
    }
    return stageById(map[heroId] || 3)
  }

  // Godot commands take plain data only. Browser rendering never consumes randomness.
  const stars = (name, data) => globalThis.StarportRules?.('stars.' + name, data)
  const RATES = Object.freeze({ur:6, ssr:32, urLimit:20, highLimit:10, newBias:0.75})
  const POOLS = {UR:[4,9,10,11],SSR:[1,2,3,12,13,14,15,16],SR:[5,6,7,8,17,18,19,20]}
  function levelStats(hero, lv, relic = null) {
    const L = Math.max(1, lv || 1)
    const rs = relic?.stats || {}
    const answer = stars('stats',{level:L,hp:hero.hpBase,atk:hero.atkBase,speed:hero.spd,hpPct:rs.hpPct||0,
      atkPct:rs.atkPct||0,bonus:rs.spdAdd||0,power:relic?.power||0})
    if (answer) return answer
    const maxHp = Math.round(hero.hpBase * (1 + (L - 1) * 0.145) * (1 + (rs.hpPct || 0)))
    const atk = Math.round(hero.atkBase * (1 + (L - 1) * 0.135) * (1 + (rs.atkPct || 0)))
    const spd = hero.spd + (rs.spdAdd || 0)
    const power = Math.round(maxHp * 0.34 + atk * 3.9 + spd * 2 + (relic?.power || 0))
    return { lv: L, maxHp, atk, spd, power }
  }

  function freshState() {
    return {
      v: 1,
      starterId: 0, // 0 表示尚未完成开局第1秒「三选一初始契约宝贝」
      crusadeRoster: [], // 玩家在讨伐主线真实结契/召唤的角色池（杜绝开局塞入超模 SSR/UR）
      reviewUnlocked: false,
      owned: [3, 8, 12],
      copies: {},
      xp: {},
      bonds: {},
      draws: 0,
      srStreak: 0,
      noUR: 0,
      commanderXp: 0,
      squad: [1, 3, 2],
      cleared: [],
      outfits: [],
      videos: [],
      gifts: 3,
      wearStrip: [],
      tamedBosses: [], // 已完成战后臣服调教领奖的首领关卡 ID
      completedTrysts: [], // 已完成个人闺房侍寝小剧场的角色 ID (1..20)
      stars: {}, // 每关最高三星评价 { [stageId]: 1..3 }
      abyssClears: 0,
      hardMode: false,
      liteFx: false,
      abyssAffix: 'standard',
      seenTips: [],
      relics: ['garter_lace', 'velvet_choker'],
      equippedRelics: { 1: 'garter_lace', 3: 'velvet_choker' },
      wardrobe3d: {},
    }
  }

  // The live profile owns a single snapshot. A stale view cannot write to another slot.
  let profile
  function bindProfile(get, commit) { profile = {get, commit} }
  function loadState(storage) {
    if (profile && storage === undefined) return profile.get().crusade ??= freshState()
    const base = freshState()
    try {
      const raw = (storage || globalThis.localStorage)?.getItem?.(CRUSADE_KEY)
      if (!raw) return base
      const p = JSON.parse(raw)
      if (!p || typeof p !== 'object') return base
      const validRelicSet = new Set(CRUSADE_RELICS.map((r) => r.id))
      const rawRelics = Array.isArray(p.relics) ? p.relics.filter((k) => validRelicSet.has(k)) : []
      const relics = [...new Set([...base.relics, ...rawRelics])]
      const equippedRelics = {}
      if (p.equippedRelics && typeof p.equippedRelics === 'object') {
        const used = new Set()
        for (const [hk, rk] of Object.entries(p.equippedRelics)) {
          const hid = Number(hk)
          if (Number.isInteger(hid) && hid >= 1 && hid <= 20 && validRelicSet.has(rk) && relics.includes(rk) && !used.has(rk)) {
            equippedRelics[hid] = rk
            used.add(rk)
          }
        }
      } else {
        Object.assign(equippedRelics, base.equippedRelics)
      }
      return {
        ...base,
        starterId: Number.isInteger(p.starterId) && p.starterId >= 0 && p.starterId <= 20 ? p.starterId : 0,
        crusadeRoster: Array.isArray(p.crusadeRoster)
          ? [...new Set(p.crusadeRoster.filter((n) => Number.isInteger(n) && n >= 1 && n <= 20))]
          : [],
        reviewUnlocked: !!p.reviewUnlocked,
        owned: Array.isArray(p.owned)
          ? [...new Set([...base.owned, ...p.owned.filter((n) => Number.isInteger(n) && n >= 1 && n <= 20)])]
          : base.owned,
        copies: p.copies && typeof p.copies === 'object' ? { ...p.copies } : {},
        xp: p.xp && typeof p.xp === 'object' ? { ...p.xp } : {},
        bonds: p.bonds && typeof p.bonds === 'object' ? { ...p.bonds } : {},
        draws: Number.isInteger(p.draws) && p.draws >= 0 ? p.draws : 0,
        srStreak: Number.isInteger(p.srStreak) && p.srStreak >= 0 ? p.srStreak : 0,
        noUR: Number.isInteger(p.noUR) && p.noUR >= 0 ? p.noUR : 0,
        commanderXp: Number.isInteger(p.commanderXp) && p.commanderXp >= 0 ? p.commanderXp : 0,
        squad: Array.isArray(p.squad) ? p.squad.filter((n) => Number.isInteger(n) && n >= 1 && n <= 20).slice(0, 3) : base.squad,
        cleared: Array.isArray(p.cleared) ? [...new Set(p.cleared.filter((n) => Number.isInteger(n) && n >= 1 && n <= 12))] : [],
        outfits: Array.isArray(p.outfits) ? [...new Set(p.outfits.filter((s) => typeof s === 'string'))] : [],
        videos: Array.isArray(p.videos) ? [...new Set(p.videos.filter((s) => typeof s === 'string'))] : [],
        gifts: Number.isInteger(p.gifts) && p.gifts >= 0 ? p.gifts : base.gifts,
        wearStrip: Array.isArray(p.wearStrip) ? [...new Set(p.wearStrip.filter((n) => Number.isInteger(n) && n >= 1 && n <= 20))] : [],
        tamedBosses: Array.isArray(p.tamedBosses) ? [...new Set(p.tamedBosses.filter((n) => Number.isInteger(n) && n >= 1 && n <= 12))] : [],
        completedTrysts: Array.isArray(p.completedTrysts)
          ? [...new Set(p.completedTrysts.filter((n) => Number.isInteger(n) && n >= 1 && n <= 20))]
          : [],
        stars: p.stars && typeof p.stars === 'object' ? { ...p.stars } : {},
        abyssClears: Number.isInteger(p.abyssClears) && p.abyssClears >= 0 ? p.abyssClears : 0,
        hardMode: !!p.hardMode,
        liteFx: !!p.liteFx,
        abyssAffix: typeof p.abyssAffix === 'string' ? p.abyssAffix : 'standard',
        seenTips: Array.isArray(p.seenTips) ? [...new Set(p.seenTips.filter((s) => typeof s === 'string'))] : [],
        relics,
        equippedRelics,
        wardrobe3d: p.wardrobe3d && typeof p.wardrobe3d === 'object' ? { ...p.wardrobe3d } : {},
      }
    } catch {
      return base
    }
  }

  function shouldBootOnboarding(_st = null, storage) {
    const cs = loadState(storage)
    return !(cs.starterId > 0) && !cs.cleared.length && !cs.crusadeRoster.length && !cs.draws && !cs.reviewUnlocked
  }

  function pickStarterCompanion(_st, cs, heroId) {
    const id = Number(heroId)
    const h = heroById(id)
    const allowed = stars('starter',{id,options:STARTER_IDS}) ?? STARTER_IDS.includes(id)
    if (!h || !allowed) return { ok: false, reason: '请选择三位初始契约少女之一' }
    cs.starterId = id
    cs.crusadeRoster = [id]
    cs.squad = [id] // 开局 1v1 单独带玩家进入首战手把手教学，绝不一次塞 3 人
    if (id > 8 && !cs.owned.includes(id)) cs.owned.push(id)
    cs.equippedRelics = { [id]: 'garter_lace' }
    return { ok: true, hero: h }
  }

  function saveState(cs, storage) {
    if (profile && storage === undefined) {
      if (profile.get().crusade !== cs) return false
      return profile.commit()
    }
    try {
      (storage || globalThis.localStorage)?.setItem?.(CRUSADE_KEY, JSON.stringify(cs))
      return true
    } catch { return false }
  }

  function resetState(storage) {
    if (profile && storage === undefined) return false
    storage ??= globalThis.localStorage
    try {
      storage?.removeItem?.(CRUSADE_KEY)
    } catch {}
  }

  function allOwnedIds(st, cs) {
    if (cs?.starterId > 0 && !cs?.reviewUnlocked) {
      return [...new Set([cs.starterId, ...(cs.crusadeRoster || [])])].filter((id) => id >= 1 && id <= 20).sort((a, b) => a - b)
    }
    const mainOwned = Array.isArray(st?.pool?.owned) ? st.pool.owned : [1, 2]
    return [...new Set([...mainOwned, ...(cs?.owned || []), ...(cs?.crusadeRoster || [])])].filter((id) => id >= 1 && id <= 20).sort((a, b) => a - b)
  }

  function heroTotalXp(st, cs, id) {
    if (id <= 8) {
      return (st?.xp?.[id] || 0) + (cs?.xp?.[id] || 0) + 30 * (st?.pool?.copies?.[id] || 0) + 50 * (cs?.copies?.[id] || 0)
    }
    return (cs?.xp?.[id] || 0) + 50 * (cs?.copies?.[id] || 0)
  }

  function heroLevel(st, cs, id) {
    return Math.min(30, 1 + Math.floor(heroTotalXp(st, cs, id) / 100))
  }

  function commanderLevel(cs) {
    return Math.min(30, 1 + Math.floor((cs?.commanderXp || 0) / 150))
  }

  function heroBond(st, cs, id) {
    return (id <= 8 ? st?.bonds?.[id] || 0 : 0) + (cs?.bonds?.[id] || 0)
  }

  function addHeroProgress(st, cs, id, addXp, addBond) {
    if (id <= 8) {
      if (st?.xp && addXp > 0) st.xp[id] = (st.xp[id] || 0) + addXp
      if (st?.bonds && addBond > 0) st.bonds[id] = (st.bonds[id] || 0) + addBond
    } else {
      if (addXp > 0) cs.xp[id] = (cs.xp[id] || 0) + addXp
      if (addBond > 0) cs.bonds[id] = (cs.bonds[id] || 0) + addBond
    }
  }

  function isStripUnlocked(st, cs, heroOrId) {
    const hero = typeof heroOrId === 'object' ? heroOrId : heroById(heroOrId)
    if (!hero) return false
    const bond = heroBond(st, cs, hero.id)
    if (bond >= 10) return true
    if (hero.stripArt && cs.outfits.includes(hero.stripArt)) return true
    return false
  }

  function syncUnlockedRelics(st, cs) {
    cs.relics ||= ['garter_lace', 'velvet_choker']
    let maxBond = 0
    for (let id = 1; id <= 20; id++) {
      const b = heroBond(st, cs, id)
      if (b > maxBond) maxBond = b
    }
    const keys = stars('relics',{items:CRUSADE_RELICS.map(r=>({id:r.id,start:!!r.defaultUnlocked,stage:r.unlockStageId||0,bond:r.unlockBond||0})),
      owned:cs.relics,cleared:cs.cleared,bond:maxBond})
    if (keys) {
      cs.relics.push(...keys)
      return keys.map(relicById)
    }
    const newlyUnlocked = []
    for (const r of CRUSADE_RELICS) {
      if (cs.relics.includes(r.id)) continue
      const byStage = r.unlockStageId && cs.cleared.includes(r.unlockStageId)
      const byBond = r.unlockBond && maxBond >= r.unlockBond
      if (r.defaultUnlocked || byStage || byBond) {
        cs.relics.push(r.id)
        newlyUnlocked.push(r)
      }
    }
    return newlyUnlocked
  }

  function unlockedRelics(st, cs) {
    syncUnlockedRelics(st, cs)
    return CRUSADE_RELICS.filter((r) => cs.relics.includes(r.id))
  }

  function heroRelic(st, cs, heroId) {
    syncUnlockedRelics(st, cs)
    const rid = cs?.equippedRelics?.[heroId]
    if (!rid || !cs.relics.includes(rid)) return null
    return relicById(rid)
  }

  function equipRelic(st, cs, heroId, relicId) {
    const h = heroById(heroId)
    if (!h) return { ok: false, reason: '未找到该角色' }
    const relic = relicId ? relicById(relicId) : null
    if (relicId && !relic) return {ok:false,reason:'未知闺房秘饰'}
    if (relic) syncUnlockedRelics(st, cs)
    const data={hero:String(h.id),item:relic?.id||'',owned:cs.relics,equipped:cs.equippedRelics||{}}
    const result=stars('equip',data)
    if (result ? !result.ok : relic && !cs.relics.includes(relic.id)) {
      return {ok:false,reason:`尚未解锁【${relic.name}】（${relic.unlockHint}）`}
    }
    if (result) cs.equippedRelics=result.equipped
    else {
      const next={...data.equipped}
      for (const k of Object.keys(next)) if (next[k] === data.item) delete next[k]
      if (relic) next[h.id]=data.item
      else delete next[h.id]
      cs.equippedRelics=next
    }
    return { ok: true, relic }
  }

  function cycleHeroRelic(st, cs, heroId) {
    const list = unlockedRelics(st, cs)
    if (!list.length) return { ok: false, reason: '暂无可用闺房秘饰' }
    cs.equippedRelics ||= {}
    const curId = cs.equippedRelics[heroId] || null
    const wornByOthers = new Set(
      Object.entries(cs.equippedRelics)
        .filter(([hk]) => Number(hk) !== Number(heroId))
        .map(([, rk]) => rk),
    )
    const freeList = list.filter((r) => !wornByOthers.has(r.id))
    const pool = freeList.length ? freeList : list
    if (!curId) {
      return equipRelic(st, cs, heroId, pool[0].id)
    }
    const idx = pool.findIndex((r) => r.id === curId)
    if (idx >= 0 && idx < pool.length - 1) {
      return equipRelic(st, cs, heroId, pool[idx + 1].id)
    }
    // 回到末尾时若存在其他未佩戴秘饰则切过去，否则卸下便于自由换装
    return equipRelic(st, cs, heroId, null)
  }

  function relationship(st, cs, id, kind, seen=false) {
    const bond=heroBond(st,cs,id)
    const owned=kind==='story'||allOwnedIds(st,cs).includes(id)
    const decision=stars('bond',{kind,owned,bond,gifts:cs.gifts,seen})
    if(decision) return decision
    const active=owned&&!seen&&(kind!=='gift'||cs.gifts>0)
    const [xp,delta,cost]=active?({gift:[35,5,1],date:[60,4,0],story:[50,4,0],touch:[0,1,0],bonus:[15,2,0]})[kind]:[0,0,0]
    return {xp,bond:delta,cost,art:bond+delta>=10||kind==='story',video:bond+delta>=20}
  }

  function giftIncense(st, cs, heroId) {
    const h = heroById(heroId)
    if (!h) return { ok: false, reason: '未找到该角色' }
    if ((cs.gifts || 0) < 1) return { ok: false, reason: '催情绯香不足，通关任意主线讨伐即可掉落！' }
    if (!allOwnedIds(st, cs).includes(h.id)) return { ok: false, reason: '请先在召唤或关卡中结契该伙伴' }
    const gain=relationship(st,cs,h.id,'gift')
    cs.gifts-=gain.cost
    addHeroProgress(st, cs, h.id, gain.xp, gain.bond)
    const bond = heroBond(st, cs, h.id)
    let newlyUnlockedArt = null
    if (gain.art && h.stripArt && !cs.outfits.includes(h.stripArt)) {
      cs.outfits.push(h.stripArt)
      newlyUnlockedArt = h.stripArt
    }
    const vStage = videoStageForHero(h.id)
    let newlyUnlockedVideo = null
    if (gain.video && vStage?.unlockVideo && !cs.videos.includes(vStage.unlockVideo.key)) {
      cs.videos.push(vStage.unlockVideo.key)
      newlyUnlockedVideo = vStage.unlockVideo
    }
    const newlyUnlockedRelics = syncUnlockedRelics(st, cs)
    return { ok: true, bond, newlyUnlockedArt, newlyUnlockedVideo, newlyUnlockedRelics }
  }

  function pickHeroTryst(st, cs, heroId, choiceIdx = 0) {
    const h = heroById(heroId)
    const tryst = trystForHero(heroId)
    if (!h || !tryst) return { ok: false, reason: '未找到该角色的闺房夜话剧本' }
    const idx = choiceIdx === 1 ? 1 : 0
    cs.completedTrysts ||= []
    let firstClear = false
    if (!cs.completedTrysts.includes(h.id)) {
      cs.completedTrysts.push(h.id)
      firstClear = true
      const gain=relationship(st,cs,h.id,'date')
      addHeroProgress(st, cs, h.id, gain.xp, gain.bond)
      if (gain.art && h.stripArt && !cs.outfits.includes(h.stripArt)) {
        cs.outfits.push(h.stripArt)
      }
      const vStage = videoStageForHero(h.id)
      if (gain.video && vStage?.unlockVideo && !cs.videos.includes(vStage.unlockVideo.key)) {
        cs.videos.push(vStage.unlockVideo.key)
      }
      syncUnlockedRelics(st, cs)
    }
    return {
      ok: true,
      firstClear,
      choiceIdx: idx,
      reply: tryst.choices[idx][1],
      bond: heroBond(st, cs, h.id),
    }
  }

  if (typeof document !== 'undefined' && !window.__crVisHooked) {
    window.__crVisHooked = true
    const syncTabHidden = () => document.body?.classList?.toggle('is-tab-hidden', !!document.hidden)
    document.addEventListener('visibilitychange', syncTabHidden)
    syncTabHidden()
  }

  let hbCtx = null
  let foleyNoiseBuf = null

  function getFoleyCtx() {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext
    if (!AC) return null
    hbCtx ??= new AC()
    if (hbCtx.state === 'suspended') hbCtx.resume().catch(() => {})
    return hbCtx
  }

  function getFoleyNoise(ac) {
    if (foleyNoiseBuf && foleyNoiseBuf.sampleRate === ac.sampleRate) return foleyNoiseBuf
    const len = Math.floor(ac.sampleRate * 0.45)
    const buf = ac.createBuffer(1, len, ac.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1
    foleyNoiseBuf = buf
    return buf
  }

  function createPan(ac, panVal = 0) {
    if (typeof ac.createStereoPanner === 'function') {
      const p = ac.createStereoPanner()
      p.pan.value = Math.max(-1, Math.min(1, panVal))
      p.connect(ac.destination)
      return p
    }
    return ac.destination
  }

  function playHeartbeat(st, intense = false) {
    if (st?.music === false) return
    try {
      const ac = getFoleyCtx()
      if (!ac) return
      const now = ac.currentTime
      const vol = Math.min(0.45, (st?.sound?.effects ?? 0.65) * (intense ? 0.55 : 0.36))
      if (vol <= 0) return
      const beats = intense ? [0, 0.14, 0.52, 0.66] : [0, 0.15]
      beats.forEach((offset, idx) => {
        const osc = ac.createOscillator()
        const gain = ac.createGain()
        osc.type = 'sine'
        const startF = idx % 2 === 0 ? 68 : 56
        osc.frequency.setValueAtTime(startF, now + offset)
        osc.frequency.exponentialRampToValueAtTime(32, now + offset + 0.13)
        gain.gain.setValueAtTime(0.001, now + offset)
        gain.gain.linearRampToValueAtTime(vol * (idx % 2 === 0 ? 1 : 0.78), now + offset + 0.022)
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.15)
        osc.connect(gain)
        gain.connect(ac.destination)
        osc.start(now + offset)
        osc.stop(now + offset + 0.16)
      })
    } catch {}
  }

  // 圣泉治愈 / 圣盾结界 / 宠幸竖琴专属立体声合成音效（彻底告别治愈技能误播金属刀剑挥砍音的问题！）
  function playSupportFoley(st, mode = 'heal') {
    if (st?.music === false) return
    try {
      const ac = getFoleyCtx()
      if (!ac) return
      const fxVol = Number.isFinite(st?.sound?.effects) ? st.sound.effects : 0.72
      if (fxVol <= 0) return
      const now = ac.currentTime

      if (mode === 'heal') {
        // 1) 温暖丝绒圣泉底垫和弦（C4 + G4 柔光涌起，温润治愈不刺耳）
        ;[261.63, 392.0].forEach((freq, idx) => {
          const pad = ac.createOscillator()
          const g = ac.createGain()
          pad.type = 'sine'
          pad.frequency.setValueAtTime(freq, now)
          g.gain.setValueAtTime(0.0008, now)
          g.gain.linearRampToValueAtTime(fxVol * (idx === 0 ? 0.14 : 0.1), now + 0.08)
          g.gain.exponentialRampToValueAtTime(0.0008, now + 0.82)
          pad.connect(g)
          g.connect(ac.destination)
          pad.start(now)
          pad.stop(now + 0.84)
        })
        // 2) 晶莹泉水气泡水滴声（6 颗灵动上扬的水珠泛音）
        ;[920, 1280, 1120, 1560, 1410, 1880].forEach((baseF, idx) => {
          const t0 = now + idx * 0.054
          const drop = ac.createOscillator()
          const dg = ac.createGain()
          drop.type = 'sine'
          drop.frequency.setValueAtTime(baseF, t0)
          drop.frequency.exponentialRampToValueAtTime(baseF * 1.46, t0 + 0.052)
          dg.gain.setValueAtTime(0.0008, t0)
          dg.gain.linearRampToValueAtTime(fxVol * 0.13, t0 + 0.01)
          dg.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.075)
          drop.connect(dg)
          dg.connect(createPan(ac, -0.45 + idx * 0.18))
          drop.start(t0)
          drop.stop(t0 + 0.08)
        })
        // 3) 圣洁竖琴与钢片琴上行大九和弦琶音（C5-E5-G5-B5-D6-G6）
        ;[523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98].forEach((freq, idx) => {
          const t0 = now + 0.03 + idx * 0.048
          const panOut = createPan(ac, -0.5 + idx * 0.2)
          const harp = ac.createOscillator()
          const bell = ac.createOscillator()
          const lp = ac.createBiquadFilter()
          const g = ac.createGain()
          const bg = ac.createGain()
          harp.type = 'triangle'
          harp.frequency.setValueAtTime(freq, t0)
          bell.type = 'sine'
          bell.frequency.setValueAtTime(freq * 2, t0)
          lp.type = 'lowpass'
          lp.frequency.setValueAtTime(2900, t0)
          g.gain.setValueAtTime(0.0008, t0)
          g.gain.linearRampToValueAtTime(fxVol * 0.19, t0 + 0.014)
          g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.54)
          bg.gain.setValueAtTime(0.0008, t0)
          bg.gain.linearRampToValueAtTime(fxVol * 0.055, t0 + 0.008)
          bg.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.26)
          harp.connect(lp)
          lp.connect(g)
          g.connect(panOut)
          bell.connect(bg)
          bg.connect(panOut)
          harp.start(t0)
          harp.stop(t0 + 0.56)
          bell.start(t0)
          bell.stop(t0 + 0.28)
        })
        return
      }

      if (mode === 'shield') {
        // 圣光晶盾展开：上扫共鸣护罩 + 澄澈 Fmaj7 水晶钟鸣和弦
        const sweep = ac.createOscillator()
        const sg = ac.createGain()
        sweep.type = 'sine'
        sweep.frequency.setValueAtTime(190, now)
        sweep.frequency.exponentialRampToValueAtTime(640, now + 0.19)
        sg.gain.setValueAtTime(0.001, now)
        sg.gain.linearRampToValueAtTime(fxVol * 0.2, now + 0.04)
        sg.gain.exponentialRampToValueAtTime(0.0008, now + 0.34)
        sweep.connect(sg)
        sg.connect(ac.destination)
        sweep.start(now)
        sweep.stop(now + 0.36)
        ;[349.23, 523.25, 659.25, 880.0, 1046.5].forEach((freq, idx) => {
          const t0 = now + idx * 0.022
          const osc = ac.createOscillator()
          const g = ac.createGain()
          osc.type = idx < 2 ? 'triangle' : 'sine'
          osc.frequency.setValueAtTime(freq, t0)
          g.gain.setValueAtTime(0.0008, t0)
          g.gain.linearRampToValueAtTime(fxVol * (0.16 - idx * 0.018), t0 + 0.012)
          g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.56)
          osc.connect(g)
          g.connect(createPan(ac, -0.36 + idx * 0.18))
          osc.start(t0)
          osc.stop(t0 + 0.58)
        })
        return
      }

      // caress / orb 柔美丝弦竖琴泛音
      ;[440, 554.37, 659.25, 880, 1108.73].forEach((freq, idx) => {
        const t0 = now + idx * 0.036
        const osc = ac.createOscillator()
        const g = ac.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, t0)
        g.gain.setValueAtTime(0.0008, t0)
        g.gain.linearRampToValueAtTime(fxVol * 0.13, t0 + 0.01)
        g.gain.exponentialRampToValueAtTime(0.0008, t0 + 0.38)
        osc.connect(g)
        g.connect(createPan(ac, -0.3 + idx * 0.15))
        osc.start(t0)
        osc.stop(t0 + 0.4)
      })
    } catch {}
  }

  // 「挥砍 → 命中」双拍重打击音效引擎（多段连击递进鼓点 + 重低音胸腔震击 + 破盾冰晶爆裂 + 完美弹反金铁交鸣）
  function playCombatImpactFoley(st, opts = {}) {
    if (st?.music === false) return
    try {
      const ac = getFoleyCtx()
      if (!ac) return
      const fxVol = Number.isFinite(st?.sound?.effects) ? st.sound.effects : 0.72
      if (fxVol <= 0) return
      const {
        isCrit = false,
        isBreak = false,
        isUlt = false,
        isOverdrive = false,
        isParry = false,
        hits = 1,
        element = '火',
        delayMs = 0,
      } = opts
      const baseT = ac.currentTime + Math.max(0, delayMs) / 1000
      const noiseBuf = getFoleyNoise(ac)

      // 多段连击前奏快节奏打击点（第 1..N-1 段）
      const subHits = Math.max(1, Math.min(5, hits))
      for (let h = 0; h < subHits - 1; h++) {
        const th = baseT + h * 0.068
        const pitchBoost = 1 + h * 0.12
        const kick = ac.createOscillator()
        const kg = ac.createGain()
        kick.type = 'triangle'
        kick.frequency.setValueAtTime(145 * pitchBoost, th)
        kick.frequency.exponentialRampToValueAtTime(46, th + 0.075)
        kg.gain.setValueAtTime(0.001, th)
        kg.gain.linearRampToValueAtTime(fxVol * 0.24, th + 0.006)
        kg.gain.exponentialRampToValueAtTime(0.0008, th + 0.085)
        kick.connect(kg)
        kg.connect(ac.destination)
        kick.start(th)
        kick.stop(th + 0.09)

        const snap = ac.createBufferSource()
        snap.buffer = noiseBuf
        const bp = ac.createBiquadFilter()
        bp.type = 'bandpass'
        bp.frequency.setValueAtTime(1650 * pitchBoost, th)
        bp.Q.value = 1.4
        const sg = ac.createGain()
        sg.gain.setValueAtTime(fxVol * 0.16, th)
        sg.gain.exponentialRampToValueAtTime(0.0008, th + 0.048)
        snap.connect(bp)
        bp.connect(sg)
        sg.connect(createPan(ac, (h % 2 === 0 ? -1 : 1) * 0.25))
        snap.start(th)
        snap.stop(th + 0.055)
      }

      // 终结重击落点（Sub-bass 胸腔重锤 + 护甲撕裂瞬态 + 元素爆燃）
      const tf = baseT + (subHits - 1) * 0.068
      const heavyWeight = isUlt ? 0.56 : isBreak || isOverdrive || isParry ? 0.48 : isCrit ? 0.4 : 0.28
      const sub = ac.createOscillator()
      const subG = ac.createGain()
      sub.type = 'sine'
      sub.frequency.setValueAtTime(isBreak || isUlt ? 178 : 148, tf)
      sub.frequency.exponentialRampToValueAtTime(isUlt || isBreak ? 30 : 38, tf + 0.16)
      subG.gain.setValueAtTime(0.001, tf)
      subG.gain.linearRampToValueAtTime(Math.min(0.62, fxVol * heavyWeight), tf + 0.008)
      subG.gain.exponentialRampToValueAtTime(0.0008, tf + 0.18)
      sub.connect(subG)
      subG.connect(ac.destination)
      sub.start(tf)
      sub.stop(tf + 0.19)

      const crunch = ac.createBufferSource()
      crunch.buffer = noiseBuf
      const cFilter = ac.createBiquadFilter()
      cFilter.type = 'bandpass'
      const elemFreq = element === '火' ? 920 : element === '水' ? 1850 : element === '风' ? 2450 : 1550
      cFilter.frequency.setValueAtTime(isCrit || isOverdrive ? elemFreq * 1.18 : elemFreq, tf)
      cFilter.frequency.exponentialRampToValueAtTime(Math.max(320, elemFreq * 0.45), tf + 0.14)
      cFilter.Q.value = 1.05
      const cg = ac.createGain()
      cg.gain.setValueAtTime(Math.min(0.48, fxVol * (heavyWeight * 0.78)), tf)
      cg.gain.exponentialRampToValueAtTime(0.0008, tf + 0.15)
      crunch.connect(cFilter)
      cFilter.connect(cg)
      cg.connect(ac.destination)
      crunch.start(tf)
      crunch.stop(tf + 0.16)

      // 弱点护盾击碎 BREAK：清脆炸裂的高频冰晶碎裂群音！
      if (isBreak) {
        ;[1760, 2380, 2940, 3620, 4280, 5040].forEach((cf, idx) => {
          const tc = tf + idx * 0.011
          const shard = ac.createOscillator()
          const sg = ac.createGain()
          shard.type = idx % 2 === 0 ? 'triangle' : 'sine'
          shard.frequency.setValueAtTime(cf, tc)
          shard.frequency.exponentialRampToValueAtTime(cf * 0.72, tc + 0.15)
          sg.gain.setValueAtTime(0.001, tc)
          sg.gain.linearRampToValueAtTime(fxVol * 0.14, tc + 0.006)
          sg.gain.exponentialRampToValueAtTime(0.0008, tc + 0.17)
          shard.connect(sg)
          sg.connect(createPan(ac, -0.5 + idx * 0.2))
          shard.start(tc)
          shard.stop(tc + 0.18)
        })
      }

      // 完美弹反 PERFECT PARRY：凌厉刀锋金铁交鸣 CLANG！
      if (isParry) {
        ;[1390, 2095, 3180, 4460].forEach((pf, idx) => {
          const osc = ac.createOscillator()
          const pg = ac.createGain()
          osc.type = idx === 0 ? 'triangle' : 'sine'
          osc.frequency.setValueAtTime(pf, tf)
          osc.frequency.exponentialRampToValueAtTime(pf * 0.96, tf + 0.28)
          pg.gain.setValueAtTime(0.001, tf)
          pg.gain.linearRampToValueAtTime(fxVol * (0.22 - idx * 0.035), tf + 0.005)
          pg.gain.exponentialRampToValueAtTime(0.0008, tf + 0.3)
          osc.connect(pg)
          pg.connect(ac.destination)
          osc.start(tf)
          osc.stop(tf + 0.32)
        })
      }
    } catch {}
  }

  // 敌军高危出手前奏蓄力预警音（提示玩家按 Space 触发魅影弹反）
  function playEnemyWindupCue(st, isHeavy = false) {
    if (st?.music === false) return
    try {
      const ac = getFoleyCtx()
      if (!ac) return
      const fxVol = Number.isFinite(st?.sound?.effects) ? st.sound.effects : 0.72
      if (fxVol <= 0) return
      const now = ac.currentTime
      const osc = ac.createOscillator()
      const g = ac.createGain()
      osc.type = 'sawtooth'
      const lp = ac.createBiquadFilter()
      lp.type = 'lowpass'
      lp.frequency.setValueAtTime(isHeavy ? 1400 : 1050, now)
      osc.frequency.setValueAtTime(isHeavy ? 210 : 260, now)
      osc.frequency.exponentialRampToValueAtTime(isHeavy ? 620 : 520, now + 0.22)
      g.gain.setValueAtTime(0.001, now)
      g.gain.linearRampToValueAtTime(fxVol * 0.14, now + 0.05)
      g.gain.exponentialRampToValueAtTime(0.0008, now + 0.25)
      osc.connect(lp)
      lp.connect(g)
      g.connect(ac.destination)
      osc.start(now)
      osc.stop(now + 0.26)
    } catch {}
  }

  // 真人女声优娇喘/湿吻/舐音/高潮实录音效播放器（兼容 HTTP 与离线单文件 Blob URL，自动避让重叠语音并保持真实人声共振峰）
  let activeEroticAudio = null
  let pendingEroticTimer = 0
  const basicAltToggle = { 1: 0, 2: 0, 3: 0, 4: 0 }
  let caressAltToggle = 0

  function stopEroticSfx() {
    if (pendingEroticTimer) {
      clearTimeout(pendingEroticTimer)
      pendingEroticTimer = 0
    }
    try {
      if (activeEroticAudio && !activeEroticAudio.paused) {
        activeEroticAudio.pause()
        activeEroticAudio.currentTime = 0
      }
    } catch {}
    activeEroticAudio = null
  }

  function playEroticSfx(st, asset, clipName, heroId = 0, delayMs = 0, volScale = 1) {
    if (st?.music === false || !asset || typeof Audio === 'undefined') return
    if (pendingEroticTimer) {
      clearTimeout(pendingEroticTimer)
      pendingEroticTimer = 0
    }
    const run = () => {
      pendingEroticTimer = 0
      if (st?.music === false) return
      try {
        if (activeEroticAudio && !activeEroticAudio.paused) {
          activeEroticAudio.pause()
          activeEroticAudio.currentTime = 0
        }
        const audio = new Audio(asset(clipName))
        const fxVol = Number.isFinite(st?.sound?.effects) ? st.sound.effects : 0.75
        if (fxVol <= 0) return
        audio.volume = Math.min(1, Math.max(0.14, fxVol * 0.98 * volScale))
        if (heroId > 0) {
          // 保持真人声优天然喉音共振峰，仅做极细腻 ±1.2% 语速微差区分同声线角色
          const rateJitter = (((heroId * 5) % 3) - 1) * 0.012
          audio.playbackRate = Math.max(0.97, Math.min(1.03, 1 + rateJitter))
        }
        activeEroticAudio = audio
        audio.play()?.catch?.(() => {})
      } catch {}
    }
    if (delayMs > 0) pendingEroticTimer = setTimeout(run, delayMs)
    else run()
  }

  // 治愈 / 护盾技能专用轻柔舒缓吐息（轻柔音量衬托圣泉竖琴水音，绝不误播激烈攻击娇喝）
  function playSoftSupportVoice(st, asset, hero, mode = 'heal') {
    const vt = hero?.voiceType || 2
    const clip = mode === 'heal' ? 'erotic_caress.mp3' : `erotic_basic_${vt}.mp3`
    playEroticSfx(st, asset, clip, hero?.id || 0, 35, 0.5)
  }

  function playHeroMoveEroticSfx(st, asset, hero, moveType, delayMs = 0) {
    const vt = hero?.voiceType || 1
    let key
    if (moveType === 'climax') {
      key = 'erotic_climax.mp3'
    } else if (moveType === 'ult') {
      key = `erotic_ult_${vt}.mp3`
    } else if (moveType === 'skill') {
      key = `erotic_skill_${vt}.mp3`
    } else {
      basicAltToggle[vt] = (basicAltToggle[vt] + 1) % 2
      key = basicAltToggle[vt] === 1 ? `erotic_basic_${vt}b.mp3` : `erotic_basic_${vt}.mp3`
    }
    playEroticSfx(st, asset, key, hero?.id || 0, delayMs)
  }

  let lobbyTalkToggle = 0
  function playLobbyVoice(st, asset, heroId = 1, zoneOrMode = 'talk') {
    const h = heroById(heroId) || ROSTER[0]
    if (zoneOrMode === 'talk') {
      lobbyTalkToggle = (lobbyTalkToggle + 1) % 3
      playHeartbeat(st, false)
      if (lobbyTalkToggle === 1) playEroticSfx(st, asset, 'erotic_kiss.mp3', h.id, 0)
      else playHeroMoveEroticSfx(st, asset, h, lobbyTalkToggle === 2 ? 'skill' : 'basic')
      return
    }
    const z = Number(zoneOrMode)
    playHeartbeat(st, z === 3 || z === 5)
    if (z === 1) playEroticSfx(st, asset, 'erotic_kiss.mp3', h.id, 0)
    else if (z === 2) playEroticSfx(st, asset, 'erotic_lick.mp3', h.id, 0)
    else if (z === 3) playHeroMoveEroticSfx(st, asset, h, 'skill')
    else if (z === 4) playEroticSfx(st, asset, 'erotic_caress.mp3', h.id, 0)
    else if (z === 5) playHeroMoveEroticSfx(st, asset, h, 'ult')
    else playHeroMoveEroticSfx(st, asset, h, 'basic')
  }

  function normalizeSquad(st, cs) {
    const owned = allOwnedIds(st, cs)
    const slots = cs.starterId>0 && !cs.reviewUnlocked && !cs.cleared.length ? 1 : 3
    cs.squad = stars('squad',{owned,squad:cs.squad,slots}) ??
      [...new Set([...cs.squad,...owned])].filter(id=>owned.includes(id)).slice(0,slots)
    return cs.squad
  }

  function formation(rows, weak) {
    const weight=Math.max(...rows.map(x=>x.power),1)*0.29
    const answer=stars('formation',{rows,weak,weight})
    if(answer) return answer
    if(rows.length<=3) return rows.map(r=>r.id)
    let best=[],score=-1
    for(let a=0;a<rows.length-2;a++) for(let b=a+1;b<rows.length-1;b++) for(let c=b+1;c<rows.length;c++){
      const team=[rows[a],rows[b],rows[c]]
      const total=team.reduce((n,r)=>n+r.power+(weak.includes(r.element)?weight:0),0)
        +weight*(1.8*team.some(r=>r.sustain)+1.4*team.some(r=>r.breaker)+0.4*new Set(team.map(r=>r.element)).size)
      if(total>score){score=total;best=team.map(r=>r.id)}
    }
    return best
  }
  function autoBestSquad(st,cs,target=STAGES.find(s=>!cs.cleared.includes(s.id))||STAGES.at(-1)) {
    const rows=allOwnedIds(st,cs).map(id=>{
      const h=heroById(id)
      return {id,element:h.element,power:levelStats(h,heroLevel(st,cs,id)).power,
        sustain:h.role==='治愈'||h.role==='守护',breaker:h.role==='破盾'}
    })
    cs.squad=formation(rows,target.weak||[])
    normalizeSquad(st,cs)

    // 自动按职能智能佩戴最强 3 件已解锁闺房情趣信物
    const avail = [...unlockedRelics(st, cs)].sort((a, b) => b.power - a.power)
    const used = new Set()
    cs.equippedRelics ||= {}
    for (const hid of cs.squad) {
      const h = heroById(hid)
      const match =
        avail.find((r) => !used.has(r.id) && r.preferRoles?.includes(h.role)) ||
        avail.find((r) => !used.has(r.id))
      if (match) {
        equipRelic(st, cs, hid, match.id)
        used.add(match.id)
      }
    }
    return cs.squad
  }

  // 20 人五属性扩充抽卡（严格不触碰 st.pool.copies 保证 Archive.pack 100% 兼容！）
  function nextOdds(st,cs) {
    const owned=allOwnedIds(st,cs), {noUR,srStreak}=cs
    const base=stars('odds',{rules:RATES,noUR,srStreak})
    const ur=noUR>=RATES.urLimit-1 ? 100 : RATES.ur
    const ssr=ur===100 ? 0 : srStreak>=RATES.highLimit-1 ? 100-ur : RATES.ssr
    const ranks=base ?? {UR:ur,SSR:ssr,SR:100-ur-ssr}
    const heroes=[]
    for(const [rank,ids] of Object.entries(POOLS)) {
      const unseen=ids.filter(id=>!owned.includes(id))
      const bias=unseen.length ? RATES.newBias : 0
      for(const id of ids){
        const weight=(1-bias)/ids.length + (unseen.includes(id) ? bias/unseen.length : 0)
        heroes.push({rank,id,chance:ranks[rank]*weight})
      }
    }
    return {ranks,heroes}
  }
  function summonExpanded(st, cs, count, rng = Math.random, trial = false) {
    if (!Number.isInteger(count) || count < 1) return []
    if (!trial && (st.pool.tickets || 0) < count) return []
    const results=[]
    const owned = allOwnedIds(st,cs)
    // Trial is an isolated fork of the current streaks, including duplicates within a ten-pull.
    let {noUR,srStreak}=cs
    for(let i=0;i<count;i++){
      const roll=rng(), prefer=rng(), pick=rng()
      let result=stars('draw',{rules:RATES,pools:POOLS,owned,noUR,srStreak,roll,prefer,pick})
      if(!result) {
        const rank = noUR>=RATES.urLimit-1 || roll*100<RATES.ur ? 'UR' :
          srStreak>=RATES.highLimit-1 || roll*100<RATES.ur+RATES.ssr ? 'SSR':'SR'
        const bucket=POOLS[rank], unseen=bucket.filter(id=>!owned.includes(id))
        const pool=unseen.length&&prefer<RATES.newBias?unseen:bucket
        const id=pool[Math.min(pool.length-1,Math.floor(pick*pool.length))]
        result={id,isNew:!owned.includes(id),noUR:rank==='UR'?0:noUR+1,srStreak:rank==='SR'?srStreak+1:0}
      }
      const {id,isNew}=result
      if(isNew) owned.push(id)
      noUR=result.noUR
      srStreak=result.srStreak
      if (!trial) {
        st.pool.tickets--
        cs.draws++
        cs.noUR=noUR
        cs.srStreak=srStreak
        cs.crusadeRoster ||= []
        const alreadyInRoster = cs.crusadeRoster.includes(id)
        if (!alreadyInRoster) cs.crusadeRoster.push(id)
        if (id <= 8) {
          if (!st.pool.owned.includes(id)) st.pool.owned.push(id)
          else if (!cs.starterId || alreadyInRoster) {
            cs.copies[id] = (cs.copies[id] || 0) + 1
            addHeroProgress(st, cs, id, 50, 1)
          }
        } else {
          if (!cs.owned.includes(id)) cs.owned.push(id)
          else if (!cs.starterId || alreadyInRoster) {
            cs.copies[id] = (cs.copies[id] || 0) + 1
            addHeroProgress(st, cs, id, 50, 1)
          }
        }
        if (cs.starterId > 0 && cs.squad.length < 3 && !cs.squad.includes(id)) {
          cs.squad.push(id)
        }
      }
      results.push({ hero: heroById(id), isNew })
    }
    return results
  }

  // ================== 正统三人小队 VS 多目标编队 + 团长秘术 + 破盾双飞追击引擎 ==================
  const ENEMY_INTENTS = [
    { key: 'strike', label: '裂爪重击（单体破甲）', mult: 1.16, aoe: false },
    { key: 'aoe', label: '绯雾冲击（全体催情）', mult: 0.84, aoe: true },
    { key: 'heavy', label: '魔核狂暴（高危蓄击）', mult: 1.56, aoe: false },
    { key: 'seduce', label: '魅惑榨取（引爆催情）', mult: 0.84, aoe: true },
  ]

  const COMMANDER_SKILLS = [
    { key: 'caress', icon: '💋', name: '爱抚催情', cd: 2, hotkey: 'Q', desc: '爱抚当前行动女伴，立即注入 +35% 绯欲值并赋予 2 回合攻击增幅！' },
    { key: 'incense', icon: '🍷', name: '迷香破甲', cd: 2, hotkey: 'W', desc: '向敌阵倾洒催情秘香，全体敌军削减 1 层护盾并附加 2 回合【破绽】！' },
    { key: 'nectar', icon: '💞', name: '甘露共饮', cd: 3, hotkey: 'E', desc: '全队姐妹恢复 22% 最大生命并额外获得 +1 点战技点（✦）！' },
  ]

  // 三部位弱点战术瞄准（破核打断蓄力 / 碎衣攻心爆绯欲珠 / 封脉断翼降敌攻）
  const AIM_ZONES = [
    { key: 'core', icon: '⚡', name: '破核', label: '破核打断', hotkey: 'Z', desc: '瞄准魔核/头冠：对高危蓄力敌军额外击碎 1 层护盾，破盾爆发伤害 +20%！' },
    { key: 'chest', icon: '♥', name: '攻心', label: '碎衣攻心', hotkey: 'X', desc: '瞄准胸甲/魅心：附加 2 回合【破绽】易伤 (+25%)，并震落绯欲魂珠（出招女伴绯欲 +15%）！' },
    { key: 'limb', icon: '🩸', name: '封脉', label: '断翼封脉', hotkey: 'C', desc: '瞄准羽翼/足肢：附加 2 回合【虚弱】（敌方攻击伤害降低 30%，群攻额外衰减）！' },
  ]

  function setAimZone(b, zoneKey) {
    if (!b || !AIM_ZONES.some((z) => z.key === zoneKey)) return false
    b.aimZone = zoneKey
    return true
  }

  function nextUnstrippedPart(foe, avoidGuarded = true) {
    if (!foe?.hasPartStrip) return 'chest'
    const open = STRIP_PARTS.map((p) => p.key).filter((k) => !foe.strippedParts?.[k])
    if (!open.length) return 'chest'
    if (avoidGuarded && foe.guardedPart) {
      const safe = open.find((k) => k !== foe.guardedPart)
      if (safe) return safe
    }
    return open[0]
  }

  function selectBodyPart(b, partKey, enemyIdx = null) {
    if (!b || b.phase !== 'play') return false
    const meta = STRIP_PARTS.find((p) => p.key === partKey)
    if (!meta) return false
    const idx = Number.isInteger(enemyIdx) ? enemyIdx : b.targetIdx
    const foe = b.enemies?.[idx]
    if (!foe || foe.hp <= 0) return false
    b.targetIdx = idx
    foe.activePart = partKey
    b.aimZone = meta.aimKey
    return true
  }

  function kneadBossPart(b, deltaGuard = 8) {
    if (!b || b.phase !== 'play' || !b.kneadState?.active) return { ok: false, reason: '当前未处于偷袭揉捏状态' }
    const foe = b.enemies?.[b.kneadState.enemyIdx]
    if (!foe || foe.hp <= 0) {
      b.kneadState = null
      return { ok: false, reason: '目标已击败' }
    }
    const drop = Math.max(1, Number(deltaGuard) || 8)
    foe.guard = Math.max(0, Math.round((foe.guard ?? 40) - drop))
    b.kneadState.strokes = (b.kneadState.strokes || 0) + 1
    const wasReady = !!b.kneadState.readyForUlt
    const nowReady = foe.guard <= (b.kneadState.sweetThreshold ?? 25)
    b.kneadState.readyForUlt = nowReady
    const actor = b.allies[b.activeIdx] || b.allies.find((a) => a.alive)
    if (actor) {
      actor.lust = nowReady ? 100 : Math.min(100, actor.lust + 8)
    }
    if (nowReady && !wasReady) {
      const lead = b.allies[0]?.hero || actor?.hero || ROSTER[0]
      b.coachCue = { kind: 'ult', heroId: lead.id, text: lead.coachLines.ult }
      b.log.unshift(`♥ 揉捏破防就绪！「${foe.name}」的【${b.kneadState.garment}】已摇摇欲坠（防备心 ${foe.guard}%），快接【绝顶褪衣大招】将它褪下！`)
    }
    return {
      ok: true,
      guard: foe.guard,
      strokes: b.kneadState.strokes,
      readyForUlt: nowReady,
      justReachedSweetSpot: nowReady && !wasReady,
      part: b.kneadState.part,
      garment: b.kneadState.garment,
    }
  }

  function triggerRedressCounter(b, foe, reason = 'timeout') {
    if (!b || !foe || foe.hp <= 0 || !foe.hasPartStrip) return { ok: false }
    const eIdx = b.enemies.indexOf(foe)
    const living = b.allies.filter((a) => a.alive)
    // 若为回合倒计时反扑且我方拥有【守护圣盾】，圣盾可替玩家挡住一次拢衣反攻！
    const shieldedAlly = reason === 'timeout' ? living.find((a) => a.shield > 0) : null
    if (shieldedAlly) {
      const absorb = Math.min(shieldedAlly.shield, Math.max(20, Math.round(foe.atk * 0.4)))
      shieldedAlly.shield -= absorb
      foe.guardTurnsLeft = 2
      shieldedAlly.popup = { text: '🛡挡住穿衣!', heal: true }
      b.log.unshift(`🛡 圣盾阻截！${shieldedAlly.hero.full}的护盾挡住了「${foe.name}」拢回衣衫的反扑！`)
      return { ok: true, blockedByShield: true, redressedPart: null }
    }

    const strippedOrder = ['legs', 'waist', 'chest'].filter((k) => foe.strippedParts?.[k])
    const redressedPart = strippedOrder[0] || null
    let redressedGarment = null
    if (redressedPart) {
      foe.strippedParts[redressedPart] = false
      foe.stripped = false
      redressedGarment = foe.garmentNames?.[redressedPart] || '衣衫'
      b.justRedressedPart = { enemyIdx: eIdx, part: redressedPart, garment: redressedGarment, reason }
    }
    foe.guard = Math.min(100, Math.round((foe.guard ?? 40) + 45))
    foe.guardTurnsLeft = foe.guardWindowMax || 2
    foe.attacked = true

    let counterDmg = 0
    if (living.length) {
      const victim = [...living].sort((x, y) => (y.hero.role === '守护' ? 1 : 0) - (x.hero.role === '守护' ? 1 : 0) || y.hp - x.hp)[0]
      const wasDamagedBefore = !!victim.damaged
      let hit = Math.max(16, Math.round(foe.atk * (reason === 'guarded' ? 0.48 : 0.58)))
      if (victim.shield > 0) {
        const abs = Math.min(victim.shield, hit)
        victim.shield -= abs
        hit -= abs
      }
      if (hit > 0) {
        victim.hp = Math.max(1, victim.hp - hit)
        victim.jiggle = true
        victim.entangled = Math.max(victim.entangled || 0, 1)
        victim.lust = Math.min(100, victim.lust + 14)
        if (victim.hp / victim.maxHp < 0.68 || victim.lust >= 85) victim.damaged = true
        if (victim.damaged && !wasDamagedBefore && !victim.stripFlashed && victim.hero.stripArt && !b.lastAllyStrip) {
          victim.stripFlashed = true
          b.lastAllyStrip = { heroId: victim.id, hero: victim.hero, line: victim.hero.hitLine }
        }
        victim.popup = { text: `羞怒反击 -${hit}`, hurt: true }
      }
      counterDmg = hit
    }
    const lead = b.allies[0]?.hero || ROSTER[0]
    b.coachCue = { kind: 'redress', heroId: lead.id, text: lead.coachLines.redress }
    foe.popup = {
      text: redressedGarment ? `👗拢回${redressedGarment}! 防备+45%` : `💢羞怒戒备! 防备+45%`,
      crit: true,
    }
    foe.moan = redressedGarment
      ? `「哼……休想得寸进尺！这件${redressedGarment}本小姐穿回去了！」`
      : `「别碰那里！防备重新拉满了，看你还怎么偷袭！」`
    b.log.unshift(
      redressedGarment
        ? `💢 羞怒反攻穿衣！「${foe.name}」趁隙反击（-${counterDmg}），防备心回升至 ${foe.guard}% 并重新穿上了【${redressedGarment}】！`
        : `💢 护羞反攻！「${foe.name}」拍开你的试探反击（-${counterDmg}），防备心回升至 ${foe.guard}%！`,
    )
    foe.activePart = nextUnstrippedPart(foe, true)
    return { ok: true, blockedByShield: false, redressedPart, redressedGarment, counterDmg, guard: foe.guard }
  }

  function toggleOverdrive(b, forceVal = undefined) {
    if (!b || b.phase !== 'play') return { ok: false, reason: '战斗未在进行中' }
    const next = typeof forceVal === 'boolean' ? forceVal : !b.overdrive
    if (next && b.sp < 1) {
      return { ok: false, reason: '至少需要 1 点战技点（✦）方可点燃【🔥绯欲燃魂】增幅！' }
    }
    b.overdrive = next
    return { ok: true, overdrive: b.overdrive }
  }

  function collectBattleOrb(b, preferredKind = 'lust') {
    if (!b || b.phase !== 'play') return { ok: false }
    const actor = b.allies[b.activeIdx] || b.allies.find((a) => a.alive)
    if (!actor || !actor.alive) return { ok: false }
    const allyIdx = b.allies.indexOf(actor)
    if (preferredKind === 'sp' || actor.lust >= 100) {
      if (b.sp < b.maxSp) {
        b.sp = Math.min(b.maxSp, b.sp + 1)
        actor.popup = { text: '✦星能+1', heal: true }
        return { ok: true, kind: 'sp', amount: 1, allyIdx, hero: actor.hero }
      }
    }
    actor.lust = Math.min(100, actor.lust + 12)
    actor.popup = { text: '♥魂珠+12%', heal: true }
    return { ok: true, kind: 'lust', amount: 12, allyIdx, hero: actor.hero }
  }

  function syncTarget(b) {
    if (!b.enemies?.length) return
    if (b.enemies[b.targetIdx] && b.enemies[b.targetIdx].hp > 0) return
    const aliveIdx = b.enemies.findIndex((e) => e.hp > 0)
    b.targetIdx = aliveIdx >= 0 ? aliveIdx : b.enemies.length - 1
  }

  function selectTarget(b, idx) {
    if (!b || !b.enemies?.[idx] || b.enemies[idx].hp <= 0) return false
    b.targetIdx = idx
    return true
  }

  // 战前克制诊断：统计当前三人小队中有多少人命中目标关卡的弱点属性
  function squadCounterStats(squadIds, stage) {
    if (!stage || !Array.isArray(squadIds)) return { count: 0, matchedIds: [] }
    const weakSet = new Set(stage.weak || [])
    const matchedIds = squadIds.filter((id) => {
      const h = heroById(id)
      return h && weakSet.has(h.element)
    })
    return { count: matchedIds.length, matchedIds }
  }

  // 后宫三人编队侍寝羁绊共鸣（根据出战女伴属性、职能与稀有度自动激活全队被动）
  function squadResonances(squadIds) {
    if (!Array.isArray(squadIds) || !squadIds.length) return { list: [], weakBonus: 0, atkBonus: 0, hpBonus: 0, regenPct: 0, chainDualBonus: 0 }
    const heroes = squadIds.map((id) => heroById(id)).filter(Boolean)
    const elemSet = new Set(heroes.map((h) => h.element))
    const hasOffense = heroes.some((h) => h.role === '强袭' || h.role === '破盾')
    const hasSustain = heroes.some((h) => h.role === '守护' || h.role === '治愈')
    const urCount = heroes.filter((h) => h.rank === 'UR').length
    const list = []
    let weakBonus = 0
    let atkBonus = 0
    let hpBonus = 0
    let regenPct = 0
    let chainDualBonus = 0
    if (heroes.length >= 3 && elemSet.size === heroes.length) {
      weakBonus += 0.12
      list.push({ key: 'tri-elem', icon: '🌸', name: '百花争艳', desc: '三色异香共鸣：全队命中弱点伤害 +12%' })
    } else if (heroes.length >= 2 && elemSet.size < heroes.length) {
      atkBonus += 0.12
      list.push({ key: 'same-elem', icon: '🔥', name: '同源春潮', desc: '同系姐妹共鸣：全队攻击伤害 +12%' })
    }
    if (hasOffense && hasSustain) {
      hpBonus += 0.1
      regenPct += 0.05
      list.push({ key: 'balanced', icon: '💞', name: '后宫礼赞', desc: '攻守兼备：最大生命 +10%，每回合末回血 5%' })
    }
    if (urCount >= 2) {
      chainDualBonus += 0.2
      list.push({ key: 'queens', icon: '👑', name: '女皇临朝', desc: '双皇同榻：双飞追击与双姝合欢伤害 +20%' })
    }
    return { list, weakBonus, atkBonus, hpBonus, regenPct, chainDualBonus }
  }

  // Commands carry no DOM references, RNG, audio or mutable game state.
  // Keep the pure fallbacks available when WebGL or the WASM runtime is unavailable.
  function raidRule(name, data, fallback) {
    return globalThis.StarportRules?.('raid.' + name, data) ?? fallback(data)
  }

  function allyEffSpd(a) {
    const mult = 1 + (a.spdBuff > 0 ? 0.18 : 0) - (a.entangled > 0 ? 0.12 : 0)
    return Math.max(60, Math.round(a.spd * mult))
  }

  // 选出下一个行动女伴：第 1 回合严格遵循玩家编队战术顺位（领队挂印 -> 2号位连携），第 2 回合起按实时有效速度（allyEffSpd）抢先出手！
  function pickNextAllyIndex(b, forNewRound = false) {
    if (!b || !Array.isArray(b.allies)) return -1
    return raidRule('turn', {
      first: (b.round || 1) <= 1 && !forNewRound,
      active: b.activeIdx,
      speeds: b.allies.map(a => a.alive && !a.acted ? allyEffSpd(a) : 0)
    }, ({first, active, speeds}) => {
      let pick = -1
      for (let i = 0; i < speeds.length; i++) {
        if (!speeds[i]) continue
        if (first && i > active) return i
        if (pick < 0 || (!first && speeds[i] > speeds[pick])) pick = i
      }
      return pick
    })
  }

  // 动态头像环速度行动队列（与真实出手逻辑 100% 同步：首回合反映编队顺位，次轮起实时反映速度增益、金铃秘饰与催情减速）
  function buildActionTimeline(b) {
    if (!b) return []
    const queue = []
    const cur = b.allies[b.activeIdx]
    if (cur && cur.alive && !cur.acted) {
      queue.push({ kind: 'ally', isNow: true, id: cur.id, name: cur.hero.name, spd: allyEffSpd(cur), strip: cur.damaged })
    }
    const restCandidates = b.allies
      .map((a, idx) => ({ a, idx, spd: allyEffSpd(a) }))
      .filter((x) => x.a.alive && !x.a.acted && x.idx !== b.activeIdx)
    if ((b.round || 1) <= 1) {
      restCandidates.sort((x, y) => {
        const xAfter = x.idx > b.activeIdx ? 0 : 1
        const yAfter = y.idx > b.activeIdx ? 0 : 1
        return xAfter - yAfter || x.idx - y.idx
      })
    } else {
      restCandidates.sort((x, y) => y.spd - x.spd || x.idx - y.idx)
    }
    for (const { a, spd } of restCandidates) {
      queue.push({ kind: 'ally', isNow: false, id: a.id, name: a.hero.name, spd, strip: a.damaged })
    }
    for (const e of b.enemies) {
      if (e.hp <= 0) continue
      queue.push({
        kind: 'foe',
        isNow: false,
        foeId: e.foeId,
        enemyArt: e.enemyArt || null,
        bossHeroId: e.bossHero?.id || 0,
        stripped: !!e.stripped,
        name: e.name,
        broken: e.broken,
        heavy: !e.broken && e.intent?.key === 'heavy',
        spd: e.broken ? 0 : 98 + (e.slot === 'vanguard' ? 8 : 0),
      })
    }
    const nextRoundAllies = b.allies
      .filter((a) => a.alive)
      .sort((x, y) => allyEffSpd(y) - allyEffSpd(x))
    for (const a of nextRoundAllies) {
      if (queue.length >= 7) break
      queue.push({ kind: 'ally', isNow: false, nextRound: true, id: a.id, name: a.hero.name, spd: allyEffSpd(a), strip: a.damaged })
    }
    return queue.slice(0, 7)
  }

  function findDualUltPartner(b) {
    if (!b || b.phase !== 'play') return null
    const actor = b.allies[b.activeIdx]
    if (!actor || !actor.alive || actor.lust < 100) return null
    const readySisters = b.allies.filter((a) => a.alive && a !== actor && a.lust >= 100)
    if (!readySisters.length) return null
    return readySisters.sort((x, y) => y.atk - x.atk)[0]
  }

  function nextEnemyIntent(e, affixKey = 'standard') {
    const result = raidRule('intent', {
      trait: e.trait?.key || '', enraged: !!e.enraged, affix: affixKey, pos: e.seqPos || 0,
    }, ({trait, enraged, affix, pos}) => {
      const caster = trait === 'aphro' || trait === 'queen'
      const seq = caster ? (affix === 'lust_mark' ? [1,3,2,3] : enraged ? [2,1,3,2] : [1,3,0,2])
        : (trait === 'fury' || enraged ? [2,0,2,1] : [0,1,2])
      const next = (pos + 1) % seq.length
      return {next, index: seq[next]}
    })
    e.seqPos = result.next
    e.intentIdx = result.index
    e.intent = ENEMY_INTENTS[e.intentIdx] || ENEMY_INTENTS[0]
  }

  function hasActiveVanguardCover(b, targetEnemy) {
    if (!b || !targetEnemy || targetEnemy.slot !== 'leader') return false
    return b.enemies.some((v) => v.slot === 'vanguard' && v.hp > 0 && !v.broken)
  }

  // 四大职能战术专精被动（全角色上阵自动生效，编队界面与战斗实时联动）
  const ROLE_PASSIVES = {
    强袭: { key: 'exec', name: '绝顶处决', desc: '对破防眩晕或生命 ≤50% 的敌军造成处决伤害 +22%' },
    破盾: { key: 'pierce', name: '破甲追风', desc: '对未破防魔障穿透增伤 +18%；击破敌盾时自身提速 2 回合并返还 +1✦（每回合1次）' },
    守护: { key: 'aegis', name: '圣盾援护', desc: '在场且友军持盾时全队受群攻伤害 -18%；自身持盾受击触发荆棘反震' },
    治愈: { key: 'nectar', name: '春宵芳泽', desc: '治疗溢出量的 35% 凝结为 2 回合珍珠护盾；净化催情缠绕时赋予 2 回合攻击增幅' },
  }

  // 实时招式战术预演引擎（零状态突变：精确推算受影响目标、削盾格数、是否破防/打断蓄力、元素合欢反应与前排掩护）
  function previewBattleMove(b, actionKey = 'basic') {
    if (!b || b.phase !== 'play') return { ok: false, scope: 'none', targets: [], targetAllyIndices: [], tags: [] }
    const livingAllies = b.allies.map((a, i) => ({ a, i })).filter((x) => x.a.alive)
    const livingEnemies = b.enemies.map((e, i) => ({ e, i })).filter((x) => x.e.hp > 0)

    if (actionKey === 'cmd:caress') {
      const idx = b.allies[b.activeIdx]?.alive ? b.activeIdx : livingAllies[0]?.i ?? 0
      return { ok: true, actionKey, scope: 'allies', targets: [], targetAllyIndices: [idx], tags: ['♥绯欲+35% · 攻速↑'] }
    }
    if (actionKey === 'cmd:nectar') {
      const anyEnt = livingAllies.some((x) => (x.a.entangled || 0) > 0)
      return {
        ok: true,
        actionKey,
        scope: 'allies',
        targets: [],
        targetAllyIndices: livingAllies.map((x) => x.i),
        tags: [anyEnt ? '✨群疗+净化 · +1✦' : '💞群疗22% · +1✦'],
      }
    }
    if (actionKey === 'cmd:incense') {
      const targets = livingEnemies.map(({ e, i }) => {
        const shred = !e.broken && e.toughness > 0 ? 1 : 0
        const willBreak = shred > 0 && shred >= e.toughness
        const willInterrupt = willBreak && (e.intent?.key === 'heavy' || e.intent?.key === 'seduce')
        return {
          enemyIdx: i,
          shred,
          willBreak,
          willInterrupt,
          hitWeak: true,
          reaction: null,
          guardedByCover: false,
          primeElem: e.elemMark ? null : '月',
        }
      })
      const tags = []
      if (targets.some((t) => t.willInterrupt)) tags.push('⚡打断蓄力!')
      else if (targets.some((t) => t.willBreak)) tags.push('💥群体破防!')
      else tags.push('🍷全敌-1◆ · 挂月印')
      return { ok: true, actionKey, scope: 'all-enemies', targets, targetAllyIndices: [], tags }
    }

    const actor = b.allies[b.activeIdx]
    if (!actor || !actor.alive) return { ok: false, scope: 'none', targets: [], targetAllyIndices: [], tags: [] }
    const h = actor.hero
    const rs = actor.relic?.stats || {}
    const relicBreakAdd = rs.extraBreak || 0
    const aim = b.aimZone || 'core'

    if (actionKey === 'skill' && (h.skill.kind === 'heal' || h.skill.kind === 'shield')) {
      const tags = []
      if (h.skill.kind === 'heal') {
        const anyEnt = livingAllies.some((x) => (x.a.entangled || 0) > 0)
        const anyHighHp = livingAllies.some((x) => x.a.hp / x.a.maxHp >= 0.85)
        if (anyEnt) tags.push(h.role === '治愈' ? '✨净化+加攻' : '✨净化催情')
        if (h.role === '治愈' && anyHighHp) tags.push('🫧溢出凝盾')
      } else {
        tags.push('🛡圣盾援护')
      }
      return {
        ok: true,
        actionKey,
        scope: 'allies',
        targets: [],
        targetAllyIndices: livingAllies.map((x) => x.i),
        tags,
      }
    }

    const usedOverdrive =
      actionKey === 'basic' ? !!(b.overdrive && b.sp >= 1) : actionKey === 'skill' ? !!(b.overdrive && b.sp >= 2) : false
    const canDetonate = usedOverdrive || actionKey !== 'basic'
    const hitAll =
      actionKey === 'ult' ||
      actionKey === 'dualUlt' ||
      (usedOverdrive && livingEnemies.length > 1) ||
      (actionKey === 'skill' && h.skill.kind === 'aoe')

    syncTarget(b)
    const primaryRef = b.enemy
    const candidateEnemies = hitAll ? livingEnemies : livingEnemies.filter((x) => x.e === primaryRef)

    const targets = candidateEnemies.map(({ e, i }) => {
      const isMain = e === primaryRef
      const reaction = canDetonate && e.elemMark && e.elemMark !== h.element ? resolveElemReaction(e.elemMark, h.element) : null
      const hitWeak = e.weak.includes(h.element)
      const isChargingHeavy = !e.broken && e.intent?.key === 'heavy'
      const coreChargeShred = aim === 'core' && isChargingHeavy ? 1 : 0

      let extraBreak = 0
      if (actionKey === 'basic') {
        if (usedOverdrive && isMain) {
          extraBreak = 1 + relicBreakAdd
        }
      } else if (actionKey === 'skill') {
        if (h.skill.kind === 'aoe') {
          extraBreak = (hitWeak ? 1 : 0) + relicBreakAdd + (usedOverdrive ? 1 : 0)
        } else if (isMain) {
          extraBreak = (h.skill.kind === 'break' ? 2 : hitWeak ? 1 : 0) + relicBreakAdd + (usedOverdrive ? 1 : 0)
        } else if (usedOverdrive) {
          extraBreak = 1
        }
      } else if (actionKey === 'ult') {
        const mainBrk = h.ult.kind === 'healAttack' || h.ult.kind === 'shieldAttack' ? 2 : h.rank === 'UR' ? 3 : 2
        extraBreak = (isMain || h.ult.kind === 'aoe' ? mainBrk : 1) + relicBreakAdd
      } else if (actionKey === 'dualUlt') {
        extraBreak = 4 + relicBreakAdd
      }

      const {actualShred: shred, brokeNow: willBreak, resistance} = raidBreak(b, e, hitWeak, reaction, extraBreak, coreChargeShred)
      const willInterrupt = willBreak && (e.intent?.key === 'heavy' || e.intent?.key === 'seduce')
      const guardedByCover = hasActiveVanguardCover(b, e) && !(reaction && reaction.ignoreCover)
      return {
        enemyIdx: i,
        isMain,
        shred,
        resistance,
        willBreak,
        willInterrupt,
        hitWeak,
        reaction,
        guardedByCover,
        primeElem: !reaction ? h.element : null,
      }
    })

    const tags = []
    const mainT = targets.find((t) => t.isMain) || targets[0]
    const rxnT = targets.find((t) => t.reaction)
    if (targets.some((t) => t.willInterrupt)) tags.push({ text: '⚡打断蓄力!', tone: 'break' })
    else if (targets.some((t) => t.willBreak)) tags.push({ text: '💥一击破防!', tone: 'break' })
    if (rxnT?.reaction) tags.push({ text: `✦${rxnT.reaction.name}`, tone: 'rxn' })
    if (mainT?.resistance && !mainT.willBreak) tags.push({text:'压制−' + mainT.resistance + '%', tone:'warn'})
    if (tags.length < 2 && mainT) {
      if (mainT.shred > 0 && !mainT.willBreak) tags.push({ text: `削盾-${mainT.shred}◆`, tone: 'shred' })
      else if (actionKey === 'basic' && !usedOverdrive && mainT.primeElem) {
        const curMark = primaryRef?.elemMark
        if (curMark !== mainT.primeElem) tags.push({ text: `挂印·${mainT.primeElem}`, tone: 'prime' })
      }
      if (tags.length < 2 && mainT.guardedByCover && !hitAll && !mainT.willBreak) {
        tags.push({ text: '🛡掩护-36%', tone: 'warn' })
      }
    }
    return {
      ok: true,
      actionKey,
      scope: hitAll ? 'all-enemies' : 'enemy',
      targets,
      targetAllyIndices: [],
      tags: tags.slice(0, 2),
    }
  }
  // 五属性元素印记与异色战技/燃魂/奥义引爆【合欢元素反应】（覆盖全部 10 种双属性异色组合）
  function resolveElemReaction(markElem, hitElem) {
    if (!markElem || !hitElem || markElem === hitElem) return null
    const pair = raidRule('reaction',{mark:markElem,hit:hitElem},({mark,hit})=>{
      const elements=[mark,hit].sort().join('+')
      return ({'火+风':'firestorm','水+火':'vaporize','光+火':'radiance','光+水':'aurora','光+风':'aurora','光+月':'eclipse'})[elements] || 'corrosion'
    })
    if (pair === 'firestorm') {
      return {
        key: 'firestorm',
        name: '烈风焚城',
        color: '#ff6838',
        sub: '#6dffb8',
        mult: 1.24,
        splashMult: 0.45,
        desc: '伤害 +24%，掀起火龙卷对其他敌军溅射 45% 攻击伤害',
      }
    }
    if (pair === 'vaporize') {
      return {
        key: 'vaporize',
        name: '绯雾蒸腾',
        color: '#4ce8ff',
        sub: '#ff5e8e',
        mult: 1.35,
        addVuln: 2,
        dropOrb: 'lust',
        desc: '蒸发爆发伤害 +35%，附加 2 回合【破绽】并震落绯欲魂珠',
      }
    }
    if (pair === 'radiance') {
      return {
        key: 'radiance',
        name: '炽阳圣裁',
        color: '#ffe074',
        sub: '#ff5e3a',
        mult: 1.28,
        extraShred: 1,
        desc: '圣焰贯顶伤害 +28%，无视弱点额外击碎 1 层护盾',
      }
    }
    if (pair === 'aurora') {
      return {
        key: 'aurora',
        name: '圣泉极光',
        color: '#5effc8',
        sub: '#ffe074',
        mult: 1.2,
        healAllyPct: 0.14,
        shieldAllyPct: 0.1,
        desc: '伤害 +20%，折射极光为最低血量女伴恢复 14% 生命与 10% 圣盾',
      }
    }
    if (pair === 'eclipse') {
      return {
        key: 'eclipse',
        name: '破戒极昼',
        color: '#d48cff',
        sub: '#ffe074',
        mult: 1.26,
        ignoreCover: true,
        extraShred: 1,
        desc: '无视前排掩护伤害 +26%，并额外击碎 1 层弱点护盾',
      }
    }
    return {
      key: 'corrosion',
      name: '魅影蚀心',
      color: '#ff5ca8',
      sub: '#c68cff',
      mult: 1.22,
      addVuln: 2,
      addWeaken: 2,
      dropOrb: 'lust',
      desc: '蚀心爆发伤害 +22%，同时附加 2 回合【破绽】与【虚弱】',
    }
  }

  function createBattle({ squadIds, stage, levelFn, prechargeLust = false, preludeBuff = null, relicFn = null, hardMode = false, abyssClears = 0, abyssAffixKey = 'standard' }) {
    const affix = stage?.isAbyssTrial ? abyssAffixByKey(abyssAffixKey) : ABYSS_AFFIXES[0]
    const isBareVow = affix.key === 'bare_vow'
    const isLustMark = affix.key === 'lust_mark'
    const isElemSpring = affix.key === 'elem_spring'
    const resonance = squadResonances(squadIds)
    const allies = squadIds.map((id) => {
      const h = heroById(id) || ROSTER[0]
      const relic = typeof relicFn === 'function' ? relicFn(h.id) : null
      const rs = relic?.stats || {}
      const stObj = levelStats(h, levelFn(h.id), relic)
      const maxHp = Math.round(stObj.maxHp * (1 + resonance.hpBonus))
      const rawBaseLust = prechargeLust ? 100 : preludeBuff === 'lust' ? 78 : isLustMark ? 50 : 25
      const initShield = rs.startShieldPct ? Math.round(maxHp * rs.startShieldPct) : 0
      return {
        id: h.id,
        hero: h,
        relic,
        lv: stObj.lv,
        hp: maxHp,
        maxHp,
        atk: Math.round(stObj.atk * (1 + resonance.atkBonus + (isBareVow ? 0.32 : 0))),
        spd: stObj.spd,
        shield: initShield,
        shieldTurns: initShield > 0 ? 2 : 0,
        lust: Math.min(100, rawBaseLust + (rs.startLust || 0)),
        atkBuff: preludeBuff === 'lust' ? 2 : 0,
        spdBuff: preludeBuff === 'lust' ? 2 : 0,
        entangled: 0,
        damaged: isBareVow,
        jiggle: false,
        moan: null,
        acted: false,
        alive: true,
        popup: null,
        stripFlashed: isBareVow,
        stats: { dmgDealt: 0, shieldsBroken: 0, reactions: 0, supportDone: 0 },
      }
    })

    // 动态战力同步 & 炼狱死斗压制：确保高等级/全满配队伍重打任意关卡或深渊试炼均拥有饱满多回合策略博弈，杜绝一击秒杀
    const avgLv = Math.max(1, Math.round(allies.reduce((s, a) => s + a.lv, 0) / Math.max(1, allies.length)))
    const recLv = Math.max(1, stage.recLv || 1)
    const {scaledStageHp, scaledStageAtk, toughBonus, effLv} = raidRule('scale', {
      avgLv, recLv, abyss: !!stage.isAbyssTrial, clears: abyssClears || 0,
      hard: !!hardMode, relics: allies.filter(a => a.relic).length, chapter: stage.chapter || 1,
      hp: stage.hp, atk: stage.atk
    }, d => {
      const lv = d.abyss ? Math.max(d.recLv, d.avgLv + Math.min(12, d.clears * 2) + (d.hard ? 3 : 0))
        : d.hard ? Math.max(d.recLv + 2, d.avgLv + 2)
        : d.avgLv > d.recLv + 1 ? d.recLv + Math.round((d.avgLv - d.recLv) * 0.94) : d.recLv
      const scale = k => (1 + (lv - 1) * k) / (1 + (d.recLv - 1) * k)
        * (1 + (!d.abyss && d.avgLv > d.recLv + 2 ? d.relics * 0.06 : 0))
      // Chapters 2–4 reward breaking a shield before the telegraphed attack.
      const depth = Math.max(0, Math.min(3, d.chapter - 1))
      return {
        effLv:lv,
        scaledStageHp: Math.round(d.hp * scale(0.145) * (d.hard ? 1.24 : 1) * (1 + depth * 0.09)),
        scaledStageAtk: Math.round(d.atk * scale(0.135) * (d.hard ? 1.16 : 1) * (1 + depth * 0.15)),
        toughBonus: d.hard || lv >= d.recLv + 8 ? 1 : 0
      }
    })
    const baseTough = stage.toughness + toughBonus

    const bossHero = stage.bossHeroId ? heroById(stage.bossHeroId) : null
    const leaderTrait = FOE_TRAITS[stage.traitKey] || (bossHero ? FOE_TRAITS.queen : FOE_TRAITS.aphro)
    const makeLeaderStripFields = () =>
      stage.stripPoseArt
        ? {
            hasPartStrip: true,
            stripPoseArt: stage.stripPoseArt,
            garmentNames: BOSS_GARMENTS[bossHero?.id || 'moth'] || BOSS_GARMENTS.moth,
            strippedParts: { chest: false, waist: false, legs: false },
            activePart: 'chest',
            guardedPart: null,
            guard: preludeBuff === 'shred' ? 72 : 100,
            maxGuard: 100,
            guardWindowMax: stage.id === 1 ? 4 : 2,
            guardTurnsLeft: stage.id === 1 ? 4 : 2,
            _skipGuardTick: false,
          }
        : { hasPartStrip: false }
    const enemies = []
    if (stage.vanguard) {
      const vHp = Math.round(scaledStageHp * 0.38)
      const vTough = Math.max(2, baseTough - 1)
      const vTrait = FOE_TRAITS[stage.vanguard.traitKey] || FOE_TRAITS.aphro
      const vStartIdx = vTrait.key === 'fury' ? 2 : 0
      enemies.push({
        slot: 'vanguard',
        roleTag: '前排护卫',
        name: stage.vanguard.name,
        foeId: stage.vanguard.foeId,
        enemyArt: stage.vanguard.enemyArt || null,
        trait: vTrait,
        bossHero: null,
        hp: vHp,
        maxHp: vHp,
        foeShield: 0,
        atk: Math.round(scaledStageAtk * 0.54),
        toughness: preludeBuff === 'shred' ? Math.max(1, vTough - 1) : vTough,
        maxToughness: vTough,
        weak: stage.weak.slice(0, 2),
        broken: false,
        stripped: false,
        enraged: false,
        elemMark: null,
        vuln: preludeBuff === 'shred' ? 2 : 0,
        weakened: 0,
        seqPos: 0,
        intentIdx: vStartIdx,
        intent: ENEMY_INTENTS[vStartIdx],
        popup: null,
        moan: null,
        attacked: false,
      })
      const bHp = Math.round(scaledStageHp * (stage.isBoss ? 0.88 : 0.80))
      const lStartIdx = 1
      enemies.push({
        slot: 'leader',
        roleTag: stage.isBoss ? '首领核心' : '后排主怪',
        name: stage.name,
        foeId: stage.foeId,
        enemyArt: stage.enemyArt || null,
        trait: leaderTrait,
        bossHero,
        hp: bHp,
        maxHp: bHp,
        foeShield: 0,
        atk: Math.round(scaledStageAtk * (stage.isBoss ? 1.02 : 0.92)),
        toughness: preludeBuff === 'shred' ? Math.max(1, baseTough - 1) : baseTough,
        maxToughness: baseTough,
        weak: stage.weak,
        broken: false,
        stripped: false,
        enraged: false,
        elemMark: null,
        vuln: preludeBuff === 'shred' ? 2 : 0,
        weakened: 0,
        seqPos: 0,
        intentIdx: lStartIdx,
        intent: ENEMY_INTENTS[lStartIdx],
        popup: null,
        moan: null,
        attacked: false,
        ...makeLeaderStripFields(),
      })
    } else {
      enemies.push({
        slot: 'leader',
        roleTag: '裂隙妖姬',
        name: stage.name,
        foeId: stage.foeId,
        enemyArt: stage.enemyArt || null,
        trait: leaderTrait,
        bossHero,
        hp: scaledStageHp,
        maxHp: scaledStageHp,
        foeShield: 0,
        atk: scaledStageAtk,
        toughness: preludeBuff === 'shred' ? Math.max(1, baseTough - 1) : baseTough,
        maxToughness: baseTough,
        weak: stage.weak,
        broken: false,
        stripped: false,
        enraged: false,
        elemMark: null,
        vuln: preludeBuff === 'shred' ? 2 : 0,
        weakened: 0,
        seqPos: 0,
        intentIdx: 0,
        intent: ENEMY_INTENTS[0],
        popup: null,
        moan: null,
        attacked: false,
        ...makeLeaderStripFields(),
      })
    }

    const introLog = preludeBuff === 'lust'
      ? `💋 战前亲密激励生效！全队初始绯欲提升至 78% 且获得 2 回合攻击增幅！`
      : preludeBuff === 'shred'
        ? `🍷 战前催情秘香生效！全体敌军护盾削减 1 层并陷入 2 回合【破绽】易伤！`
        : enemies.length > 1
          ? `遭遇【${stage.vanguard.name} + ${stage.name}】！前排未破防时替首领掩护减伤 36%，请先击破前排或用群攻破局！`
          : `遭遇 ${stage.name}！未破防魔障减免 32% 伤害，命中【${stage.weak.join('/')}】弱点破盾方可打出崩解爆发！`

    const b = {
      stage,
      bossHero,
      resonance,
      effectiveLv: effLv,
      hardMode: !!hardMode,
      abyssAffix: affix,
      levelSynced: effLv > recLv,
      round: 1,
      sp: prechargeLust ? 5 : isElemSpring ? 3 : 2,
      maxSp: 5,
      activeIdx: 0,
      targetIdx: enemies.length - 1,
      aimZone: 'core',
      interactiveStripMode: false,
      kneadState: null,
      justStrippedPart: null,
      justRedressedPart: null,
      justShyCountered: null,
      coachCue: stage.stripPoseArt
        ? { kind: 'aim', heroId: allies[0]?.id || 1, text: (allies[0]?.hero || ROSTER[0]).coachLines.aim }
        : null,
      overdrive: false,
      combo: 0,
      maxCombo: 0,
      enemyTurnPending: false,
      lastParried: false,
      lastOrbDrop: null,
      lastReactions: [],
      lastAllyStrip: null,
      _breakerRefundedThisRound: false,
      phase: 'play',
      shake: false,
      cmdUsedThisRound: false,
      cmdCd: { caress: 0, incense: 0, nectar: 0 },
      lastChain: null,
      log: [introLog],
      cutin: null,
      allies,
      enemies,
    }
    Object.defineProperty(b, 'enemy', {
      enumerable: true,
      get() {
        return b.enemies[b.targetIdx] || b.enemies[0]
      },
    })
    return b
  }

  function clearPopups(b) {
    b.shake = false
    b.lastChain = null
    b.lastBossStrip = false
    b.lastInterrupt = false
    b.lastCallout = null
    b.lastBrokeIndices = []
    b.lastReactions = []
    b.lastAllyStrip = null
    b.lastOrbDrop = null
    b.lastParried = false
    b.lastPhaseAwaken = null
    b.lastEnemyIntentKey = null
    b.lastSeduceDrained = false
    b._chestLustGranted = false
    b.justStrippedPart = null
    b.justRedressedPart = null
    b.justShyCountered = null
    for (const e of b.enemies) {
      e.popup = null
      e.moan = null
      e.attacked = false
    }
    for (const a of b.allies) {
      a.popup = null
      a.jiggle = false
      a.moan = null
    }
  }

  function rewardChargeInterrupt(b, brokenEnemy) {
    if (!brokenEnemy || (brokenEnemy.intent?.key !== 'heavy' && brokenEnemy.intent?.key !== 'seduce')) return false
    brokenEnemy.fullStun = true
    b.lastInterrupt = true
    b.sp = Math.min(b.maxSp, b.sp + 1)
    for (const a of b.allies) {
      if (!a.alive) continue
      a.lust = Math.min(100, a.lust + 25)
    }
    b.log.unshift(`⚡ 高危杀招打断！成功瓦解「${brokenEnemy.name}」的【${brokenEnemy.intent.label.split('（')[0]}】，敌方完全眩晕且全队获 +25% 绯欲与 +1✦！`)
    return true
  }

  // 团长专属秘术（每回合免费施放 1 次，不消耗女伴出手回合；爱抚催情支持定向点选任意存活姐妹促成双姝合欢！）
  function commanderAct(b, cmdKey, targetAllyIdx = null) {
    if (!b || b.phase !== 'play') return { ok: false, reason: '战斗未在进行中' }
    const meta = COMMANDER_SKILLS.find((s) => s.key === cmdKey)
    if (!meta) return { ok: false, reason: '未知团长秘术' }
    if (b.cmdUsedThisRound) return { ok: false, reason: '本回合已施展过团长秘术，下一回合可再次调情助战' }
    if ((b.cmdCd[cmdKey] || 0) > 0) return { ok: false, reason: `【${meta.name}】冷却中（剩余 ${b.cmdCd[cmdKey]} 回合）` }

    clearPopups(b)
    b.cmdUsedThisRound = true
    b.cmdCd[cmdKey] = meta.cd
    const explicitAlly = Number.isInteger(targetAllyIdx) && b.allies[targetAllyIdx]?.alive ? b.allies[targetAllyIdx] : null
    const actor = explicitAlly || b.allies[b.activeIdx] || b.allies.find((a) => a.alive)

    if (cmdKey === 'caress' && actor) {
      const targetSlotIdx = b.allies.indexOf(actor)
      actor.lust = Math.min(100, actor.lust + 35)
      actor.atkBuff = Math.max(actor.atkBuff, 2)
      actor.spdBuff = Math.max(actor.spdBuff || 0, 2)
      actor.jiggle = true
      actor.damaged = true
      actor.moan = actor.hero.hitLine
      actor.popup = { text: '♥绯欲+35%', heal: true }
      b.lastCallout = { actor: '团长宠幸 · ' + actor.hero.name, skill: '💋 爱抚催情', tone: 'pink' }
      b.log.unshift(`💋 团长施展【爱抚催情】宠幸${actor.hero.full}敏感腰肢，绯欲暴涨 +35% 且攻速双升！`)
      return {
        ok: true,
        targetHero: actor.hero,
        targetAllyIdx: targetSlotIdx,
        fx: { fxId: actor.hero.fxId, fxKind: 'caress', targetAllyIdx: targetSlotIdx, scope: 'allies', shake: false },
        heartbeat: true,
      }
    }

    if (cmdKey === 'incense') {
      let brokeAny = false
      for (let ei = 0; ei < b.enemies.length; ei++) {
        const e = b.enemies[ei]
        if (e.hp <= 0) continue
        e.vuln = Math.max(e.vuln, 2)
        if (!e.elemMark) e.elemMark = '月'
        let interrupted = false
        if (!e.broken && e.toughness > 0) {
          e.toughness = Math.max(0, e.toughness - 1)
          if (e.toughness === 0) {
            e.broken = true
            brokeAny = true
            b.lastBrokeIndices.push(ei)
            interrupted = rewardChargeInterrupt(b, e)
            if (e.bossHero && !e.stripped) {
              e.stripped = true
              e.moan = e.bossHero.hitLine
            }
          }
        }
        e.popup = { text: interrupted ? '⚡蓄力打断!' : e.broken ? '💥酥麻破防!' : '🍷破绽-1盾', crit: e.broken }
      }
      b.shake = brokeAny
      b.lastCallout = { actor: '团长秘术', skill: '🍷 迷香破甲', tone: 'gold' }
      b.log.unshift(`🍷 团长倾洒【迷香破甲】！敌方全体护盾削减 1 层并陷入 2 回合【破绽】（受伤 +25%）！`)
      return {
        ok: true,
        fx: { fxId: 6, fxKind: 'incense', element: '月', elemColor: '#ff70b8', scope: 'all-enemies', shake: brokeAny, crit: true, brokeIndices: [...b.lastBrokeIndices] },
        heartbeat: brokeAny,
      }
    }

    if (cmdKey === 'nectar') {
      b.sp = Math.min(b.maxSp, b.sp + 1)
      let cleansed = 0
      for (const a of b.allies) {
        if (!a.alive) continue
        const healAmt = Math.round(a.maxHp * 0.22)
        a.hp = Math.min(a.maxHp, a.hp + healAmt)
        if (a.entangled > 0) {
          a.entangled = 0
          cleansed++
        }
        a.popup = { text: `+${healAmt}${cleansed ? ' 净化' : ''}`, heal: true }
      }
      b.lastCallout = { actor: '团长秘术', skill: '💞 甘露共饮', tone: 'cyan' }
      b.log.unshift(`💞 团长开启【甘露共饮】！全队恢复 22% 生命、净化催情缠绕并获得 +1 点战技点！`)
      return { ok: true, fx: { fxId: 2, fxKind: 'heal', scope: 'allies', shake: false }, heartbeat: false }
    }

    return { ok: false, reason: '秘术施放失败' }
  }

  function triggerBossPhase2(b, e) {
    if (!b || !e || e.enraged) return false
    e.enraged = true
    e.broken = false
    if (b.stage.chapter >= 3 || b.stage.isAbyssTrial) e.maxToughness += 1
    e.toughness = e.maxToughness
    e.foeShield = Math.round(e.maxHp * 0.18)
    e.atk = Math.round(e.atk * 1.22)
    e.intentIdx = 2
    e.intent = ENEMY_INTENTS[2]
    if (e.bossHero) {
      e.stripped = true
      b.lastBossStrip = true
      e.moan = e.bossHero.cutinLine || e.bossHero.hitLine
    }
    // 二阶狂暴觉醒震波：立即震退全队并播撒魅雾压血线（保留至少 1 HP，迫使玩家抉择净疗/护盾/破核/弹反！）
    let pulseTotal = 0
    for (const a of b.allies) {
      if (!a.alive) continue
      let wave = Math.max(15, Math.round(e.atk * 0.48))
      if (a.shield > 0) {
        const abs = Math.min(a.shield, wave)
        a.shield -= abs
        wave -= abs
      }
      if (wave > 0 && a.hp > 1) {
        const loss = Math.min(a.hp - 1, wave)
        a.hp -= loss
        pulseTotal += loss
        a.jiggle = true
        if ((a.entangled || 0) === 0 && (e.trait?.key === 'queen' || e.trait?.key === 'aphro')) {
          a.entangled = 1
          a.damaged = true
        }
        a.popup = { text: `⚡震波 -${loss}`, hurt: true }
      }
    }
    b.shake = true
    b.lastPhaseAwaken = e.name
    b.lastCallout = { actor: e.name, skill: '⚠️ 二阶狂暴觉醒 · 魔潮震波!', tone: 'gold' }
    b.log.unshift(`⚠️ 二阶狂暴觉醒！「${e.name}」锁血释放魔潮震波（全队共受 -${pulseTotal}），重铸 ${e.maxToughness} 层护盾与 ${e.foeShield} 点魔障并蓄力终焉一击！`)
    return true
  }

  function applyEnemyHpLoss(b, e, rawDmg) {
    if (!e || e.hp <= 0 || rawDmg <= 0) return { dealt: 0, awakened: false }
    const result = raidRule('damage', {
      shield: e.foeShield || 0, hp: e.hp, maxHp: e.maxHp, raw: rawDmg,
      gate: !!(b?.stage?.isBoss && e.slot === 'leader' && !e.enraged)
    }, d => {
      const absorbed = Math.min(d.shield, d.raw)
      const gate = d.gate ? Math.max(1, Math.round(d.maxHp * 0.42)) : 0
      const remaining = d.hp - (d.raw - absorbed)
      const awaken = d.gate && remaining <= gate
      const hp = Math.max(gate, remaining)
      return {hp, shield: d.shield - absorbed, awaken, dealt: Math.max(1, d.hp - hp + absorbed)}
    })
    if (e.foeShield > 0 && result.shield === 0 && !e.broken && e.toughness > 1) e.toughness--
    e.foeShield = result.shield
    e.hp = result.hp
    return {dealt: result.dealt, awakened: result.awaken && triggerBossPhase2(b, e)}
  }

  function triggerSisterChain(b, actor, brokenEnemy) {
    if (!brokenEnemy || brokenEnemy.hp <= 0) return null
    const sisters = b.allies.filter((a) => a.alive && a !== actor)
    if (!sisters.length) return null
    const assist = [...sisters].sort((x, y) => y.atk - x.atk)[0]
    const chainMult = 1 + (assist.relic?.stats?.chainBonus || 0) + (b.resonance?.chainDualBonus || 0)
    const chainDmg = Math.max(1, Math.round(assist.atk * 0.85 * 1.5 * chainMult))
    applyEnemyHpLoss(b, brokenEnemy, chainDmg)
    if (assist.stats) assist.stats.dmgDealt += chainDmg
    assist.lust = Math.min(100, assist.lust + 18)
    assist.jiggle = true
    assist.popup = { text: '💞双飞追击!', heal: true }
    brokenEnemy.popup = {
      text: brokenEnemy.enraged && b.lastPhaseAwaken === brokenEnemy.name ? `⚠️二阶锁血! -${chainDmg}` : `💥破防+追击 -${chainDmg}`,
      crit: true,
    }
    const targetIdx = b.enemies.indexOf(brokenEnemy)
    const assistIdx = b.allies.indexOf(assist)
    const chain = {
      assistHero: assist.hero,
      assistIdx,
      fxId: assist.hero.fxId,
      targetIdx: targetIdx >= 0 ? targetIdx : b.targetIdx,
      dmg: chainDmg,
    }
    b.lastChain = chain
    b.log.unshift(`💞 姐妹双飞追击！${assist.hero.full}趁敌破防贴身掩杀，追加 ${chainDmg} 点暴击伤害（绯欲 +18%）！`)
    syncTarget(b)
    return chain
  }

  // Resolves the same shield/wall projection for tooltips and actual hits.
  function raidBreak(b, e, weak, reaction, extra, core) {
    return raidRule('break', {
      tough: e.toughness, broken: !!e.broken, weak, reaction: !!reaction,
      extra: extra + (reaction?.extraShred || 0) + core, chapter: b.stage.chapter || 1
    }, d => {
      const actualShred = d.broken ? 0 : Math.min(d.tough, d.extra + Number(d.weak))
      const brokeNow = actualShred > 0 && d.tough === actualShred
      const guarded = !d.broken && d.tough > 0 && !brokeNow && !d.reaction && !d.weak
      return {actualShred, brokeNow, resistance: guarded ? Math.min(3, Math.max(0, d.chapter-1)) * 15 : 0}
    })
  }

  function dealEnemyDamage(b, actor, rawMult, extraBreak = 0, explicitEnemy = null, isUlt = false, isAoe = false, canDetonateReaction = false) {
    syncTarget(b)
    const e = explicitEnemy || b.enemy
    if (!e || e.hp <= 0) return { dmg: 0, brokeNow: false, crit: false, chain: null, drained: 0, reaction: null }
    const rs = actor.relic?.stats || {}
    const aim = b.aimZone || 'core'
    const priorMark = e.elemMark || null
    const rxn = canDetonateReaction && priorMark && priorMark !== actor.hero.element ? resolveElemReaction(priorMark, actor.hero.element) : null
    if (rxn) e.elemMark = null
    const afKey = b.abyssAffix?.key || 'standard'
    const isChargingHeavy = !e.broken && e.intent?.key === 'heavy'
    const hitWeakElem = e.weak.includes(actor.hero.element)
    const coreChargeShred = aim === 'core' && isChargingHeavy ? 1 : 0
    const atkVal = actor.atk * (actor.atkBuff > 0 ? 1.22 : 1)
    const guardedByVanguard = hasActiveVanguardCover(b, e) && !rxn?.ignoreCover
    const effSpd = allyEffSpd(actor)
    const {actualShred, brokeNow, resistance} = raidBreak(b, e, hitWeakElem, rxn, extraBreak, coreChargeShred)
    let dmg = raidRule('hit', {
      atk: actor.atk, buff: actor.atkBuff > 0, mult: rawMult, weak: hitWeakElem, bonus: b.resonance?.weakBonus || 0,
      armor: e.trait?.key === 'armor', broken: !!e.broken, tough: e.toughness, exposed: !!e.stripped,
      finish: e.hp / e.maxHp <= 0.5, role: actor.hero.role, reaction: rxn?.mult || 0, affix: afKey,
      covered: guardedByVanguard, aoe: !!isAoe, vuln: e.vuln > 0, combo: b.combo || 0,
      relic: rs.weakBonus || 0, ultimate: !!isUlt, ultBonus: rs.ultBonus || 0, speed: effSpd,
      awaken: !!(actor.damaged && canDetonateReaction), brokeNow, core: !!coreChargeShred, resistance
    }, d => {
      const protectedFoe = !d.broken && d.tough > 0
      const wall = protectedFoe ? (d.armor ? 0.54 : 0.68) * (d.affix === 'elem_spring' ? 0.86 : 1) : 1
      const collapse = d.broken ? (d.armor ? 1.82 : d.exposed ? 1.65 : 1.55) : 1
      const role = d.role === '强袭' && (d.broken || d.finish) ? 1.22 : d.role === '破盾' && protectedFoe ? 1.18 : 1
      const reaction = d.reaction ? d.reaction * (d.affix === 'elem_spring' ? 1.55 : 1) : 1
      const combo = d.combo >= 2 ? 1 + Math.min(0.4, (d.combo - 1) * 0.05) : 1
      const total = d.atk * (d.buff ? 1.22 : 1) * d.mult * (d.weak ? 1.35 + d.bonus : 1) * wall * collapse * role
        * reaction * (d.covered ? (d.aoe ? 0.85 : 0.64) : 1) * (d.vuln ? 1.25 : 1) * combo
        * (d.weak || d.vuln ? 1 + d.relic : 1) * (d.ultimate ? 1 + d.ultBonus : 1)
        * (d.speed >= 134 ? 1.2 : d.speed >= 122 ? 1.12 : 1)
        * (d.awaken ? (d.ultimate ? 1.18 : 1.15) : 1) * (1 - d.resistance / 100)
      return Math.max(1, Math.round(total)) + (d.brokeNow ? Math.round(d.atk * (d.core ? 1.25 : 0.98) * (d.affix === 'bare_vow' ? 1.25 : 1)) : 0)
    })
    e.toughness -= actualShred
    if (brokeNow) e.broken = true
    const lossRes = applyEnemyHpLoss(b, e, dmg)
    dmg = lossRes.dealt
    if (actor.stats) {
      actor.stats.dmgDealt += dmg
      actor.stats.shieldsBroken += actualShred
    }
    if (lossRes.awakened) {
      // 二阶锁血觉醒时立即挣脱本击破防眩晕（保留 brokeNow 破盾打断结算）
      e.broken = false
    }

    const eIdx = b.enemies.indexOf(e)
    if (!rxn && e.hp > 0) {
      e.elemMark = actor.hero.element
    } else if (rxn) {
      if (actor.stats) actor.stats.reactions += 1
      if (rxn.addVuln) e.vuln = Math.max(e.vuln || 0, rxn.addVuln)
      if (rxn.addWeaken) e.weakened = Math.max(e.weakened || 0, rxn.addWeaken)
      if (rxn.dropOrb && !b.lastOrbDrop) {
        b.lastOrbDrop = { kind: rxn.dropOrb, enemyIdx: Math.max(0, eIdx) }
      }
      if (rxn.splashMult) {
        const spRaw = Math.max(1, Math.round(atkVal * rxn.splashMult))
        for (const otherFoe of b.enemies) {
          if (otherFoe === e || otherFoe.hp <= 0) continue
          const spLoss = applyEnemyHpLoss(b, otherFoe, spRaw)
          if (actor.stats) actor.stats.dmgDealt += spLoss.dealt
          otherFoe.popup = { text: `🔥焚城 -${spLoss.dealt}`, crit: true }
        }
      }
      let healedAllyIdx = -1
      if (rxn.healAllyPct) {
        const livingAllies = b.allies.filter((a) => a.alive)
        if (livingAllies.length) {
          const neediest = [...livingAllies].sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0]
          healedAllyIdx = b.allies.indexOf(neediest)
          const rHeal = Math.max(1, Math.round(neediest.maxHp * rxn.healAllyPct))
          const rShield = rxn.shieldAllyPct ? Math.round(neediest.maxHp * rxn.shieldAllyPct) : 0
          neediest.hp = Math.min(neediest.maxHp, neediest.hp + rHeal)
          if (rShield > 0) {
            neediest.shield += rShield
            neediest.shieldTurns = Math.max(neediest.shieldTurns || 0, 2)
          }
          if (actor.stats) actor.stats.supportDone += rHeal + rShield
          neediest.popup = { text: `✨极光+${rHeal}`, heal: true }
        }
      }
      if (!Array.isArray(b.lastReactions)) b.lastReactions = []
      b.lastReactions.push({ enemyIdx: Math.max(0, eIdx), markElem: priorMark, hitElem: actor.hero.element, healedAllyIdx, ...rxn })
      b.log.unshift(`✦ 元素合欢反应【${rxn.name}】（${priorMark}×${actor.hero.element}）！${rxn.desc}！`)
    }

    // 部位战术瞄准附加效果：♥攻心（碎衣易伤+震落绯欲珠）/ 🩸封脉（断翼虚弱降攻）
    let aimTag = ''
    if (aim === 'chest') {
      e.vuln = Math.max(e.vuln || 0, 2)
      aimTag = '♥碎衣 '
      if (!b._chestLustGranted) {
        b._chestLustGranted = true
        actor.lust = Math.min(100, actor.lust + 15)
        b.lastOrbDrop = { kind: 'lust', enemyIdx: Math.max(0, eIdx) }
      }
      if (e.bossHero && e.hp > 0) e.moan = e.bossHero.hitLine
    } else if (aim === 'limb') {
      e.weakened = Math.max(e.weakened || 0, 2)
      aimTag = '🩸封脉 '
    } else if (guardedByVanguard && !brokeNow && !hitWeakElem) {
      aimTag = '🛡掩护 '
    }
    if (!b.lastOrbDrop && (brokeNow || hitWeakElem)) {
      b.lastOrbDrop = { kind: brokeNow ? 'sp' : 'lust', enemyIdx: Math.max(0, eIdx) }
    }

    // 狂热连击计数攀升（超速状态 effSpd>=134 额外 +1 连击）
    b.combo = (b.combo || 0) + (brokeNow ? 2 : hitWeakElem ? 2 : 1) + (rxn ? 1 : 0) + (effSpd >= 134 ? 1 : 0)
    b.maxCombo = Math.max(b.maxCombo || 0, b.combo)

    let drained = 0
    if (rs.lifesteal && actor.alive && dmg > 0) {
      drained = Math.max(1, Math.round(dmg * rs.lifesteal))
      actor.hp = Math.min(actor.maxHp, actor.hp + drained)
      if (actor.stats) actor.stats.supportDone += drained
      actor.popup = { text: `🍷汲取+${drained}`, heal: true }
    }
    let interrupted = false
    if (brokeNow) {
      if (eIdx >= 0 && !b.lastBrokeIndices.includes(eIdx)) b.lastBrokeIndices.push(eIdx)
      b.shake = true
      b.log.unshift(`💥 弱点击破 BREAK！「${e.name}」魔障崩解受伤大幅提升！`)
      interrupted = rewardChargeInterrupt(b, e)
      if (actor.hero.role === '破盾') {
        actor.spdBuff = Math.max(actor.spdBuff || 0, 2)
        if (!interrupted && !b._breakerRefundedThisRound) {
          b._breakerRefundedThisRound = true
          b.sp = Math.min(b.maxSp, b.sp + 1)
          b.log.unshift(`⚡ 【破甲追风】触发！${actor.hero.full}击破敌盾提速 2 回合并返还 +1 点战技点！`)
        }
      }
    }
    const crit = brokeNow || !!rxn || rawMult >= 1.55 || hitWeakElem || lossRes.awakened
    e.popup = {
      text: `${lossRes.awakened ? '⚠️二阶觉醒! ' : interrupted ? '⚡蓄力打断! ' : brokeNow ? '💥破防! ' : rxn ? `✦${rxn.name}! ` : aimTag || (hitWeakElem ? '弱点! ' : '')}-${dmg}`,
      crit,
    }
    if (e.bossHero && (brokeNow || (e.hp > 0 && e.hp / e.maxHp <= 0.55))) {
      if (b.interactiveStripMode && e.hasPartStrip) {
        if (brokeNow) e.moan = e.bossHero.hitLine
      } else if (!e.stripped) {
        e.stripped = true
        b.lastBossStrip = true
        e.moan = e.bossHero.hitLine
        b.log.unshift(`♥ 战损褪衣！「${e.bossHero.full}」护甲碎裂显露绯红媚态：${e.bossHero.hitLine}`)
      } else if (brokeNow) {
        e.moan = e.bossHero.hitLine
      }
    }
    let chain = null
    if (brokeNow && e.hp > 0 && !b.lastChain && !lossRes.awakened) {
      chain = triggerSisterChain(b, actor, e)
    }
    syncTarget(b)
    return { dmg, brokeNow, crit, chain, drained, reaction: rxn }
  }

  function runEnemyTurn(b, opts = {}) {
    const afKey = b.abyssAffix?.key || 'standard'
    const affixDmgScale = afKey === 'bare_vow' ? 1.22 : 1.0
    const dmgScale = (Number.isFinite(opts.dmgScale) ? opts.dmgScale : 1.0) * affixDmgScale
    if (b.enemies.every((e) => e.hp <= 0)) {
      b.phase = 'win'
      return false
    }
    let allyWasHit = false
    for (const e of b.enemies) {
      if (e.hp <= 0) continue
      if (e.broken) {
        const isBossGroggy = !!(b.stage?.isBoss && e.slot === 'leader' && !e.fullStun)
        e.broken = false
        e.fullStun = false
        e.toughness = e.maxToughness
        if (isBossGroggy) {
          // 首领非蓄力期被破盾：虽承受高额破防伤，但仍会以 45% 威力发动【破防挣扎】反扑（鼓励玩家控盾留到狂暴蓄力/魅惑榨取回合一举完全打断！）
          const living = b.allies.filter((a) => a.alive)
          if (living.length) {
            e.attacked = true
            const t = [...living].sort((x, y) => y.hp - x.hp)[0]
            let CounterHit = Math.max(15, Math.round(e.atk * 0.46 * dmgScale))
            if (t.shield > 0) {
              const abs = Math.min(t.shield, CounterHit)
              t.shield -= abs
              CounterHit -= abs
            }
            if (CounterHit > 0) {
              t.hp = Math.max(1, t.hp - CounterHit)
              allyWasHit = true
              if (!b.lastEnemyIntentKey) b.lastEnemyIntentKey = 'groggy'
              t.jiggle = true
              t.popup = { text: `破防反扑 -${CounterHit}`, hurt: true }
            }
            b.log.unshift(`「${e.name}」挣脱破防枷锁反扑（-${CounterHit}）并重聚护盾！（提示：在首领蓄力【狂暴/榨取】时破盾可触发完全眩晕！）`)
          }
          nextEnemyIntent(e, afKey)
        } else {
          b.log.unshift(`「${e.name}」因杀招被打断或护盾破碎完全眩晕，本回合无法行动，护盾重新凝聚！`)
        }
      } else {
        e.attacked = true
        const intent = e.intent
        const rankMap = { groggy: 1, strike: 2, aoe: 3, heavy: 4, seduce: 5 }
        if ((rankMap[intent.key] || 0) >= (rankMap[b.lastEnemyIntentKey] || 0)) {
          b.lastEnemyIntentKey = intent.key
        }
        const living = b.allies.filter((a) => a.alive)
        if (living.length) {
          const isEnragedHeavy = e.enraged && intent.key === 'heavy'
          const hasGuardian = living.some((a) => a.hero.role === '守护')
          const anyShieldedAlly = living.some((a) => a.shield > 0)
          const primaryTarget = living[raidRule('target', {
            hunt: b.stage.chapter >= 2,
            units: living.map(a => ({guard: a.hero.role === '守护', hp:a.hp, effective:a.hp + (a.shield || 0)}))
          }, d => d.units.reduce((best, u, i) => {
            const old = d.units[best]
            if (u.guard !== old.guard) return u.guard ? i : best
            return (d.hunt && !u.guard ? u.effective < old.effective : u.hp > old.hp) ? i : best
          }, 0))]
          const targets = intent.aoe || isEnragedHeavy ? living : [primaryTarget]
          let totalHit = 0
          let seduceDrainCount = 0
          let seduceHealTotal = 0
          for (const t of targets) {
            const hadShieldBefore = t.shield > 0
            const {incoming, shield, detonate: isSeduceDetonate} = raidRule('counter', {
              atk:e.atk, intent:intent.key, mult:intent.mult, aoe:intent.aoe, splash:isEnragedHeavy && t !== primaryTarget,
              weakened:e.weakened > 0, aegis: targets.length > 1 && hasGuardian && anyShieldedAlly,
              mark:afKey === 'lust_mark', scale:dmgScale, parry:!!opts.parried, entangled:t.entangled > 0,
              damaged:!!t.damaged, shield:t.shield || 0
            }, d => {
              const detonate = !d.parry && d.entangled && d.intent === 'seduce'
              const status = d.entangled && !d.parry ? (detonate ? 1.42 : 1.15) + (d.mark ? 0.15 : 0) : 1
              const amount = Math.max(12, Math.round(d.atk * d.mult * (d.splash ? 0.55 : 1)
                * (d.weakened ? d.aoe ? 0.6 : 0.7 : 1) * (d.aegis ? 0.82 : 1) * status
                * (d.damaged && !d.parry ? 1.12 : 1) * d.scale))
              return {detonate, incoming:Math.max(0,amount-d.shield), shield:Math.max(0,d.shield-amount)}
            })
            t.shield = shield
            if (t.hero.role === '守护' && hadShieldBefore && !opts.parried && e.hp > 1) {
              const thornDmg = Math.min(e.hp - 1, Math.max(8, Math.round(t.atk * 0.35)))
              if (thornDmg > 0) {
                e.hp -= thornDmg
                if (t.stats) t.stats.dmgDealt += thornDmg
                e.popup = { text: `🛡荆棘反震 -${thornDmg}`, crit: false }
              }
            }
            t.hp = Math.max(0, t.hp - incoming)
            totalHit += incoming
            if (isSeduceDetonate) {
              seduceDrainCount++
              t.entangled = 0
              t.lust = Math.max(0, t.lust - 30)
              const bossLeech = Math.round(incoming * 1.45)
              e.hp = Math.min(e.maxHp, e.hp + bossLeech)
              seduceHealTotal += bossLeech
            } else {
              t.lust = Math.min(100, t.lust + 15 + (t.relic?.stats?.hitLustBonus || 0))
            }
            if (!opts.parried && intent.key === 'strike' && incoming > 0 && t.atkBuff > 0) {
              t.atkBuff = Math.max(0, t.atkBuff - 1)
            }
            const isAphroFoe = e.trait?.key === 'aphro' || e.trait?.key === 'queen'
            const inflictsEntangle = !opts.parried && intent.key !== 'seduce' && (intent.key === 'aoe' || isAphroFoe)
            const wasDamagedBefore = !!t.damaged
            if (incoming > 0) {
              allyWasHit = true
              t.jiggle = true
              if (t.alive) {
                if (isSeduceDetonate) {
                  t.damaged = true
                  t.moan = `「呀啊♥ 催情被强行引爆了……力气和绯欲都被吸走了（绯欲-24%）！」`
                } else if (inflictsEntangle && (t.entangled || 0) === 0) {
                  t.entangled = 2
                  t.damaged = true
                  t.moan = `「唔嗯♥ 催情魔雾缠上来了……需赶在【魅惑榨取】前净化（每回合绯欲+25%）！」`
                } else if (!opts.parried) {
                  t.moan = t.hero.hitLine
                }
              }
            }
            if (t.hp > 0 && (t.hp / t.maxHp < 0.68 || t.lust >= 85)) t.damaged = true
            if (t.alive && t.damaged && !wasDamagedBefore && !t.stripFlashed && t.hero.stripArt && !b.lastAllyStrip) {
              t.stripFlashed = true
              b.lastAllyStrip = { heroId: t.id, hero: t.hero, line: t.moan || t.hero.hitLine }
            }
            t.popup = {
              text: opts.parried
                ? `⚡弹反减伤 ${incoming > 0 ? '-' + incoming : '0'}`
                : opts.guarded
                  ? `🛡招架 ${incoming > 0 ? '-' + incoming : '0'}`
                  : isSeduceDetonate
                    ? `♥榨取! -${incoming}`
                    : incoming > 0
                      ? `${t.entangled === 2 && inflictsEntangle ? '♥催情 ' : ''}-${incoming}`
                      : '格挡!',
              hurt: incoming > 0 && !opts.parried && !opts.guarded,
              heal: !!opts.parried || !!opts.guarded,
            }
            if (t.hp <= 0) {
              t.alive = false
              t.acted = true
              b.combo = 0
            }
          }
          if (!opts.parried && (intent.key === 'heavy' || seduceDrainCount > 0) && (b.combo || 0) >= 2) {
            b.combo = Math.floor(b.combo * 0.5)
          }
          if (seduceHealTotal > 0) {
            b.lastSeduceDrained = true
            e.popup = { text: `♥汲取+${seduceHealTotal}`, crit: false }
          }
          const victim = targets[0]
          b.log.unshift(
            opts.parried
              ? `⚡ 魅影完美弹反！大幅卸除「${e.name}」的【${intent.label.split('（')[0]}】（仅受 -${totalHit}）并免疫催情侵蚀！`
              : opts.guarded
                ? `🛡 招架「${e.name}」的攻击，减伤 26%（受 -${totalHit}）。心形变金时点击或按空格，可触发完美弹反！`
                : seduceDrainCount > 0
                  ? `♥ 催情引爆！「${e.name}」施放【魅惑榨取】引爆催情缠绕（-${totalHit} · 夺取绯欲并回血 +${seduceHealTotal}）！下次请提前净疗或弹反！`
                  : `「${e.name}」施放【${intent.label.split('（')[0]}】${targets.length > 1 ? '席卷全队' : '重击' + victim.hero.name}（-${totalHit}）！${victim.alive ? victim.hero.hitLine : ''}`,
          )
        }
        nextEnemyIntent(e, afKey)
      }
      if (e.vuln > 0) e.vuln--
      if ((e.weakened || 0) > 0) e.weakened--
      const allPartsStripped = e.hasPartStrip ? STRIP_PARTS.every((p) => e.strippedParts?.[p.key]) : !!e.stripped
      if (b.interactiveStripMode && e.hasPartStrip && e.hp > 0 && !b.kneadState?.active && !allPartsStripped) {
        if (e._skipGuardTick) {
          e._skipGuardTick = false
        } else {
          e.guardTurnsLeft = Math.max(0, (e.guardTurnsLeft ?? (e.guardWindowMax || 2)) - 1)
        }
        if (e.guardTurnsLeft <= 0) {
          triggerRedressCounter(b, e, 'timeout')
        } else if ((b.stage?.id || 0) >= 3) {
          const openParts = STRIP_PARTS.map((p) => p.key).filter((k) => !e.strippedParts?.[k])
          const anyStripped = openParts.length < 3
          if (anyStripped && openParts.length >= 2) {
            e.guardedPart = openParts.find((k) => k !== e.activePart) || openParts[1]
          } else {
            e.guardedPart = null
          }
        }
      }
    }

    const livingAfter = b.allies.filter((a) => a.alive)
    if (!livingAfter.length) {
      b.phase = 'lose'
      b.log.unshift('小队力竭撤退……提升角色等级或编入治愈/守护伙伴再来讨伐吧！')
      return allyWasHit
    }
    const refresh = raidRule('round', {
      round:b.round, regen:b.resonance?.regenPct || 0, cooldown:b.cmdCd,
      units:b.allies.map(a=>({
        alive:a.alive, atkBuff:a.atkBuff, spdBuff:a.spdBuff, shield:a.shield, shieldTurns:a.shieldTurns,
        hp:a.hp, maxHp:a.maxHp, lust:a.lust, damaged:a.damaged, entangled:a.entangled
      }))
    }, d => ({
      round:d.round+1,
      cooldown:Object.fromEntries(Object.entries(d.cooldown).map(([key,cd])=>[key,Math.max(0,cd-1)])),
      units:d.units.map(u=>{
        const barrier = u.shield > 0 && u.shieldTurns > 0
        const entangled = u.alive && u.entangled > 0
        return {
          acted:!u.alive, atkBuff:Math.max(0,u.atkBuff-1), spdBuff:Math.max(0,u.spdBuff-1),
          shieldTurns:barrier ? u.shieldTurns-1 : 0, shield:barrier && u.shieldTurns===1 ? 0 : u.shield,
          hp:u.alive && d.regen ? Math.min(u.maxHp,u.hp+Math.max(1,Math.round(u.maxHp*d.regen))) : u.hp,
          lust:entangled ? Math.min(100,u.lust+25) : u.lust, damaged:entangled || u.damaged,
          entangled:entangled ? u.entangled-1 : u.entangled
        }
      })
    }))
    b.round = refresh.round
    b.cmdUsedThisRound = false
    b._breakerRefundedThisRound = false
    b.cmdCd = refresh.cooldown
    refresh.units.forEach((u,i)=>Object.assign(b.allies[i],u))
    b.activeIdx = pickNextAllyIndex(b, true)
    return allyWasHit
  }

  // The heart cue and the input handler must sample the same window, including both edges.
  const parryNow = () => typeof performance !== 'undefined' ? performance.now() : Date.now()
  function parryTiming(ratio) {
    if (ratio < 0.35) return { grade: 'guard', cue: '等待变金' }
    if (ratio <= 0.98) return { grade: 'perfect', cue: '立即弹反' }
    return { grade: 'guard', cue: '普通招架' }
  }

  // 完美弹反减伤 58%、反击、削盾并回复 1 战技点。普通招架仅减伤 26%。
  function resolvePendingEnemyTurn(b, opts = {}) {
    if (!b || b.phase !== 'play') return { ok: false }
    const grade = opts.grade || (opts.parried ? 'perfect' : 'miss')
    const parried = grade === 'perfect'
    const guarded = grade === 'guard'
    b.enemyTurnPending = false
    clearPopups(b)
    b.lastParried = parried
    const defender = [...b.allies].filter((a) => a.alive).sort((x, y) => y.atk - x.atk)[0] || b.allies[0]
    let counterTargetIdx = -1
    let counterDmg = 0

    if (guarded && defender) {
      b.lastCallout = { actor: defender.hero.name, skill: '🛡 偏早招架 (-26%伤)', tone: 'neutral' }
    } else if (parried && defender) {
      b.sp = Math.min(b.maxSp, b.sp + 1)
      b.combo = (b.combo || 0) + 2
      b.maxCombo = Math.max(b.maxCombo || 0, b.combo)
      for (const a of b.allies) {
        if (a.alive) a.lust = Math.min(100, a.lust + 12)
      }
      const attacker = b.enemies.find((e) => e.hp > 0 && !e.broken && e.intent?.key === 'heavy') || b.enemies.find((e) => e.hp > 0 && !e.broken)
      if (attacker) {
        counterTargetIdx = b.enemies.indexOf(attacker)
        counterDmg = Math.max(1, Math.round(defender.atk * 0.95))
        const parryLoss = applyEnemyHpLoss(b, attacker, counterDmg)
        counterDmg = parryLoss.dealt
        if (defender.stats) defender.stats.dmgDealt += counterDmg
        let brokeByParry = false
        if (!parryLoss.awakened && !attacker.broken && attacker.toughness > 0) {
          attacker.toughness = Math.max(0, attacker.toughness - 1)
          if (defender.stats) defender.stats.shieldsBroken += 1
          if (attacker.toughness === 0) {
            attacker.broken = true
            brokeByParry = true
            if (counterTargetIdx >= 0) b.lastBrokeIndices.push(counterTargetIdx)
            rewardChargeInterrupt(b, attacker)
          }
        }
        attacker.popup = { text: `${brokeByParry ? '⚡弹反破防! ' : '⚡魅影反击! '}-${counterDmg}`, crit: true }
        b.lastCallout = { actor: defender.hero.name, skill: '⚡ 完美弹反 · 魅影反击!', tone: 'cyan' }
        b.log.unshift(`⚡ 完美弹反！${defender.hero.full}看穿敌袭反戈一击，反伤 ${counterDmg} 点并削去 1 层护盾（战技点 +1 · 全队绯欲 +12%）！`)
      }
      syncTarget(b)
      if (b.enemies.every((e) => e.hp <= 0)) {
        b.phase = 'win'
        b.log.unshift(`✦ 弹反绝杀！「${b.stage.name}」敌阵在刀光反击中彻底溃灭！`)
        return {
          ok: true,
          parried: true,
          enemyTurnHit: false,
          defenderHero: defender.hero,
          defenderIdx: b.allies.indexOf(defender),
          counterTargetIdx,
          counterDmg,
          brokeIndices: [...b.lastBrokeIndices],
        }
      }
    }

    const enemyTurnHit = !!runEnemyTurn(b, { dmgScale: parried ? 0.42 : guarded ? 0.74 : 1.0, parried, guarded })
    return {
      ok: true,
      grade,
      parried,
      guarded,
      enemyTurnHit,
      defenderHero: defender?.hero || null,
      defenderIdx: defender ? b.allies.indexOf(defender) : 0,
      counterTargetIdx,
      counterDmg,
      brokeIndices: [...b.lastBrokeIndices],
    }
  }

  function supportPower(a, type, mult, scale, boost = 1) {
    return raidRule('support',{atk:a.atk, hp:a.maxHp, type, mult, scale, boost}, d => {
      if (d.type === 'heal') return Math.round((d.atk*d.mult*0.72 + d.hp*0.11)*d.scale*d.boost)
      if (d.type === 'shield') return Math.round((d.atk*d.mult + d.hp*0.14)*d.scale*d.boost)
      if (d.type === 'healAttack') return Math.round((d.atk*1.45 + d.hp*0.22)*d.scale)
      return Math.round((d.atk*1.6 + d.hp*0.18)*d.scale)
    })
  }

  function act(b, moveType, opts = {}) {
    if (!['basic','skill','ult','dualUlt'].includes(moveType)) return {ok:false, reason:'未知招式'}
    if (b.phase !== 'play') return { ok: false, reason: '战斗已结束' }
    if (b.enemyTurnPending) return { ok: false, reason: '敌方回合结算中' }
    const actor = b.allies[b.activeIdx]
    if (!actor || !actor.alive) return { ok: false, reason: '当前角色无法行动' }

    if (opts.interactiveStrip) b.interactiveStripMode = true
    const kneadReadyUlt = !!(b.kneadState?.active && b.kneadState.readyForUlt && (moveType === 'ult' || moveType === 'dualUlt'))
    if (b.kneadState?.active && moveType !== 'ult' && moveType !== 'dualUlt') {
      return {
        ok: false,
        reason: b.kneadState.readyForUlt
          ? '已揉至顺从区间，请立即点击发光的【绝顶褪衣大招】脱下她的衣服！'
          : '请先在女敌身上来回滑动鼠标/手指揉捏，将防备心揉进粉色顺从区间！',
      }
    }
    if (moveType === 'skill' && b.sp < 1) return { ok: false, reason: '战技点不足，请先用普攻积攒战技点' }
    if (moveType === 'ult' && actor.lust < 100 && !kneadReadyUlt) return { ok: false, reason: '绯欲值未满 100%' }
    const dualPartner = moveType === 'dualUlt' ? findDualUltPartner(b) : null
    if (moveType === 'dualUlt' && (!dualPartner || (actor.lust < 100 && !kneadReadyUlt))) {
      return { ok: false, reason: '需当前女伴与另一位在场姐妹同时满 100% 绯欲方可发动双姝合欢奥义！' }
    }
    const kneadFinish = kneadReadyUlt ? { ...b.kneadState } : null
    if (kneadFinish) {
      b.kneadState = null
      b.targetIdx = kneadFinish.enemyIdx
      actor.lust = 100
    }

    clearPopups(b)
    syncTarget(b)
    b.cutin = null
    const h = actor.hero
    const rs = actor.relic?.stats || {}
    const healScale = 1 + (rs.healShieldBonus || 0)
    const relicBreakAdd = rs.extraBreak || 0
    const cost = raidRule('action', {
      type:moveType, sp:b.sp, limit:b.maxSp, lust:actor.lust, boost:!!b.overdrive, bonus:rs.gainLustBonus || 0,
      damaged:!!actor.damaged, mark:b.abyssAffix?.key === 'lust_mark', refund:rs.ultRefundLust || 0
    }, d => {
      if (d.type === 'ult' || d.type === 'dualUlt') return {sp:d.sp,lust:d.refund,overdrive:false}
      const basic = d.type === 'basic'
      const overdrive = d.boost && d.sp >= (basic ? 1 : 2)
      const sp = Math.min(d.limit, d.sp + (basic ? overdrive ? -1 : 1 : overdrive ? -2 : -1))
      const base = basic ? overdrive ? 40 : 28 : overdrive ? 46 : 34
      const gain = Math.round((base + d.bonus) * ((d.mark ? 1.6 : 1) * (d.damaged ? 1.22 : 1)))
      return {sp,lust:Math.min(100,d.lust+gain),overdrive}
    })
    b.sp = cost.sp
    actor.lust = cost.lust
    const primaryTargetIdx = b.targetIdx
    let fxScope = 'enemy'
    let fxKind = 'attack'
    const usedOverdrive = cost.overdrive
    let hitCount = 1
    let totalDealtDmg = 0
    let anyCrit = false

    if (moveType === 'basic') {
      b.overdrive = false
      if (usedOverdrive) {
        fxKind = 'overdrive'
        hitCount = 3
        const targetRef = b.enemy
        const mainHit = dealEnemyDamage(b, actor, 1.65, 1 + relicBreakAdd, targetRef, false, false, true)
        totalDealtDmg += mainHit.dmg
        anyCrit = true
        for (const foe of b.enemies) {
          if (foe === targetRef || foe.hp <= 0) continue
          const spHit = dealEnemyDamage(b, actor, 0.75, 0, foe, false, true, true)
          totalDealtDmg += spHit.dmg
          fxScope = 'all-enemies'
        }
        b.shake = true
        b.lastCallout = { actor: h.full, skill: `🔥 燃魂 · ${h.basic.name}`, tone: 'gold' }
        b.log.unshift(`🔥 绯欲燃魂增幅！${h.full}轰出三连【${h.basic.name}】，强行破盾重创 ${totalDealtDmg} 点伤害！`)
      } else {
        const { dmg, crit } = dealEnemyDamage(b, actor, 1.0, 0)
        totalDealtDmg = dmg
        anyCrit = crit
        if (crit) b.shake = true
        b.lastCallout = { actor: h.name, skill: h.basic.name, tone: 'neutral' }
        b.log.unshift(`${h.full}施展【${h.basic.name}】，造成 ${dmg} 点${h.element}属性伤害（战技点 +1）！`)
      }
    } else if (moveType === 'skill') {
      b.overdrive = false
      const odScale = usedOverdrive ? 1.55 : 1.0
      const odBreak = usedOverdrive ? 1 : 0
      const sk = h.skill
      b.lastCallout = {
        actor: h.full,
        skill: `${usedOverdrive ? '🔥 燃魂 · ' : '✦ '}${sk.name}`,
        tone: usedOverdrive ? 'gold' : 'skill',
      }
      if (sk.kind === 'heal') {
        fxScope = 'allies'
        fxKind = 'heal'
        const healAmt = supportPower(actor, sk.kind, sk.mult, healScale, odScale)
        let pearlShieldCount = 0
        for (const a of b.allies) {
          if (!a.alive) continue
          const missing = Math.max(0, a.maxHp - a.hp)
          const overheal = Math.max(0, healAmt - missing)
          a.hp = Math.min(a.maxHp, a.hp + healAmt)
          let pearlAdded = 0
          if (h.role === '治愈' && overheal > 0) {
            pearlAdded = Math.round(overheal * 0.35)
            a.shield += pearlAdded
            a.shieldTurns = Math.max(a.shieldTurns || 0, 2)
            pearlShieldCount++
          }
          if (actor.stats) actor.stats.supportDone += Math.min(missing, healAmt) + pearlAdded
          if (a.entangled > 0) {
            a.entangled = 0
            if (h.role === '治愈') a.atkBuff = Math.max(a.atkBuff || 0, 2)
          }
          if (sk.buffAtk || usedOverdrive) {
            a.atkBuff = 2
            a.spdBuff = 2
            a.lust = Math.min(100, a.lust + (usedOverdrive ? 24 : 20))
          }
          a.popup = { text: `+${healAmt}${usedOverdrive ? ' 燃魂!' : ''}`, heal: true }
        }
        b.log.unshift(`${h.full}吟唱${usedOverdrive ? '燃魂圣咏' : ''}【${sk.name}】，全队恢复 ${healAmt} 点生命并抚平催情躁动${pearlShieldCount ? '（【春宵芳泽】溢出凝盾）' : ''}！`)
      } else if (sk.kind === 'shield') {
        fxScope = 'allies'
        fxKind = 'shield'
        const shAmt = supportPower(actor, sk.kind, sk.mult, healScale, odScale)
        for (const a of b.allies) {
          if (!a.alive) continue
          a.shield += shAmt
          a.shieldTurns = 2
          if (actor.stats) actor.stats.supportDone += shAmt
          if (sk.buffAtk || usedOverdrive) a.atkBuff = 2
          if (usedOverdrive) a.lust = Math.min(100, a.lust + 18)
          a.popup = { text: `护盾+${shAmt}`, heal: true }
        }
        b.log.unshift(`${h.full}展开${usedOverdrive ? '燃魂壁垒' : ''}【${sk.name}】，为全队披上 ${shAmt} 点护盾（2回合）！`)
      } else if (sk.kind === 'drain') {
        fxKind = 'drain'
        hitCount = 3
        const targetRef = b.enemy
        const hitW = targetRef ? targetRef.weak.includes(h.element) : false
        const { dmg } = dealEnemyDamage(b, actor, sk.mult * odScale, (hitW ? 1 : 0) + relicBreakAdd + odBreak, targetRef, false, false, true)
        totalDealtDmg += dmg
        anyCrit = true
        if (sk.vuln && targetRef) targetRef.vuln = Math.max(targetRef.vuln, sk.vuln)
        if (usedOverdrive) {
          for (const foe of b.enemies) {
            if (foe === targetRef || foe.hp <= 0) continue
            totalDealtDmg += dealEnemyDamage(b, actor, sk.mult * 0.65, 1, foe, false, true, true).dmg
            fxScope = 'all-enemies'
          }
        }
        const drainHeal = Math.round(totalDealtDmg * 0.35 * healScale)
        for (const a of b.allies) {
          if (!a.alive) continue
          a.hp = Math.min(a.maxHp, a.hp + drainHeal)
          if (actor.stats) actor.stats.supportDone += drainHeal
          a.popup = { text: `+${drainHeal}`, heal: true }
        }
        b.shake = true
        b.log.unshift(`${h.full}发动【${sk.name}】，狂吸 ${totalDealtDmg} 点伤害并为全队回血 +${drainHeal}！`)
      } else if (sk.kind === 'aoe') {
        fxScope = 'all-enemies'
        fxKind = usedOverdrive ? 'overdrive' : 'attack'
        hitCount = 3
        if (sk.buffAtk) for (const a of b.allies) if (a.alive) a.atkBuff = 2
        let totalDmg = 0
        for (const foe of b.enemies) {
          if (foe.hp <= 0) continue
          const hitW = foe.weak.includes(h.element)
          const { dmg } = dealEnemyDamage(b, actor, sk.mult * odScale, (hitW ? 1 : 0) + relicBreakAdd + odBreak, foe, false, true, true)
          if (sk.vuln) foe.vuln = Math.max(foe.vuln, sk.vuln)
          totalDmg += dmg
        }
        totalDealtDmg = totalDmg
        anyCrit = true
        b.shake = true
        b.log.unshift(`${h.full}施放群攻战技【${sk.name}】，横扫敌阵共造成 ${totalDmg} 点伤害！`)
      } else {
        fxKind = usedOverdrive ? 'overdrive' : 'attack'
        hitCount = 3
        const targetRef = b.enemy
        const hitW = targetRef ? targetRef.weak.includes(h.element) : false
        const extraBrk = (sk.kind === 'break' ? 2 : hitW ? 1 : 0) + relicBreakAdd + odBreak
        if (sk.buffAtk) for (const a of b.allies) if (a.alive) a.atkBuff = 2
        const { dmg } = dealEnemyDamage(b, actor, sk.mult * odScale, extraBrk, targetRef, false, false, true)
        totalDealtDmg = dmg
        anyCrit = true
        if (sk.vuln && targetRef) targetRef.vuln = Math.max(targetRef.vuln, sk.vuln)
        if (usedOverdrive) {
          for (const foe of b.enemies) {
            if (foe === targetRef || foe.hp <= 0) continue
            totalDealtDmg += dealEnemyDamage(b, actor, sk.mult * 0.65, 1, foe, false, true, true).dmg
            fxScope = 'all-enemies'
          }
        }
        b.shake = true
        b.log.unshift(`${h.full}施放${usedOverdrive ? '燃魂' : ''}战技【${sk.name}】，重创敌方 ${totalDealtDmg} 点伤害！`)
      }
    } else if (moveType === 'ult') {
      fxScope = 'all-enemies'
      fxKind = 'ult'
      hitCount = 4
      anyCrit = true
      b.shake = true
      actor.damaged = true
      actor.jiggle = true
      actor.moan = h.cutinLine
      actor.atkBuff = 2
      const ul = h.ult
      b.cutin = {
        hero: h,
        skillName: ul.name,
        line: h.cutinLine,
      }
      const primaryRef = b.enemy
      const splashAll = (mainMult, mainBreak, splashFactor = 0.6) => {
        let sum = 0
        for (const foe of b.enemies) {
          if (foe.hp <= 0) continue
          const isMain = foe === primaryRef || ul.kind === 'aoe'
          const { dmg } = dealEnemyDamage(
            b,
            actor,
            isMain ? mainMult : mainMult * splashFactor,
            (isMain ? mainBreak : 1) + relicBreakAdd,
            foe,
            true,
            true,
            true,
          )
          sum += dmg
        }
        return sum
      }
      if (ul.kind === 'healAttack') {
        fxKind = 'ult-hybrid'
        const totalDmg = splashAll(ul.mult, 2, 0.65)
        totalDealtDmg = totalDmg
        const healAmt = supportPower(actor, ul.kind, ul.mult, healScale)
        for (const a of b.allies) {
          if (!a.alive) continue
          const missing = Math.max(0, a.maxHp - a.hp)
          const overheal = Math.max(0, healAmt - missing)
          a.hp = Math.min(a.maxHp, a.hp + healAmt)
          if (a.entangled > 0) {
            a.entangled = 0
            if (h.role === '治愈') a.atkBuff = Math.max(a.atkBuff || 0, 2)
          }
          const bonusShield = Math.round(healAmt * 0.4 + (h.role === '治愈' ? overheal * 0.25 : 0))
          a.shield += bonusShield
          if (actor.stats) actor.stats.supportDone += Math.min(missing, healAmt) + bonusShield
          a.shieldTurns = 2
          a.spdBuff = 2
          a.popup = { text: `+${healAmt}`, heal: true }
        }
        b.log.unshift(`♥ 绯欲奥义【${ul.name}】！${h.full}轰出 ${totalDmg} 点伤害并令全队满溢回春！`)
      } else if (ul.kind === 'shieldAttack') {
        fxKind = 'ult-hybrid'
        const totalDmg = splashAll(ul.mult, 2, 0.65)
        totalDealtDmg = totalDmg
        const shAmt = supportPower(actor, ul.kind, ul.mult, healScale)
        for (const a of b.allies) {
          if (!a.alive) continue
          a.shield += shAmt
          a.shieldTurns = 2
          if (actor.stats) actor.stats.supportDone += shAmt
          a.popup = { text: `护盾+${shAmt}`, heal: true }
        }
        b.log.unshift(`♥ 绯欲奥义【${ul.name}】！${h.full}造成 ${totalDmg} 点暴击并刷新全队圣盾！`)
      } else {
        const totalDmg = splashAll(ul.mult, h.rank === 'UR' ? 3 : 2, 0.6)
        totalDealtDmg = totalDmg
        if (h.id === 9) {
          for (const a of b.allies) if (a.alive && a.id !== h.id) a.lust = Math.min(100, a.lust + 30)
        }
        b.log.unshift(`♥ 绯欲爆衣奥义【${ul.name}】！${h.full}倾泻 ${totalDmg} 点毁灭暴击！`)
      }
    } else if (moveType === 'dualUlt' && dualPartner) {
      fxScope = 'all-enemies'
      fxKind = 'ult-hybrid'
      hitCount = 5
      anyCrit = true
      b.shake = true
      const pHero = dualPartner.hero
      const pRs = dualPartner.relic?.stats || {}
      dualPartner.lust = pRs.ultRefundLust || 0
      actor.damaged = true
      dualPartner.damaged = true
      actor.jiggle = true
      dualPartner.jiggle = true
      actor.atkBuff = 2
      dualPartner.atkBuff = 2
      actor.spdBuff = 2
      dualPartner.spdBuff = 2
      b.cutin = {
        isDual: true,
        hero: h,
        partnerHero: pHero,
        skillName: `${h.name} × ${pHero.name} · 双姝合欢极乐终章`,
        line: `${h.cutinLine} ${pHero.cutinLine}`,
      }
      let totalDmg = 0
      const combinedMult = (h.ult.mult + pHero.ult.mult) * 0.88 * (1 + (b.resonance?.chainDualBonus || 0))
      for (const foe of b.enemies) {
        if (foe.hp <= 0) continue
        const { dmg } = dealEnemyDamage(b, actor, combinedMult, 4 + relicBreakAdd, foe, true, true, true)
        foe.vuln = Math.max(foe.vuln, 2)
        totalDmg += dmg
      }
      totalDealtDmg = totalDmg
      if (actor.stats && dualPartner.stats) {
        const share = Math.round(totalDmg * 0.45)
        actor.stats.dmgDealt = Math.max(0, actor.stats.dmgDealt - share)
        dualPartner.stats.dmgDealt += share
      }
      for (const a of b.allies) {
        if (!a.alive) continue
        const healAmt = Math.round(a.maxHp * 0.25)
        a.hp = Math.min(a.maxHp, a.hp + healAmt)
        if (actor.stats) actor.stats.supportDone += Math.round(healAmt * 0.5)
        if (dualPartner.stats) dualPartner.stats.supportDone += Math.round(healAmt * 0.5)
        a.entangled = 0
        a.atkBuff = Math.max(a.atkBuff, 2)
        a.spdBuff = Math.max(a.spdBuff || 0, 2)
        a.popup = { text: `💞合欢+${healAmt}`, heal: true }
      }
      b.log.unshift(`💞 双姝合欢奥义！【${h.full} × ${pHero.full}】交叠褪衣倾泻 ${totalDmg} 点极乐暴击、击碎 4 层护盾并令全队回春提速！`)
    }

    const actingSlotIdx = b.activeIdx
    const leadCoachHero = b.allies[0]?.hero || h
    const stripTargetFoe = b.enemies[primaryTargetIdx]
    let enteredKneadNow = false

    // 1) 若本次大招是在【偷袭揉捏顺从区间】内接出的终结技 -> 缓慢脱去目标单部位服装！
    if (kneadFinish && stripTargetFoe?.hasPartStrip) {
      stripTargetFoe.strippedParts[kneadFinish.part] = true
      b.justStrippedPart = {
        enemyIdx: kneadFinish.enemyIdx,
        part: kneadFinish.part,
        garment: kneadFinish.garment,
      }
      b.lastBossStrip = true
      const openLeft = STRIP_PARTS.map((p) => p.key).filter((k) => !stripTargetFoe.strippedParts[k])
      const strippedCnt = 3 - openLeft.length
      if (!openLeft.length) {
        stripTargetFoe.stripped = true
        stripTargetFoe.guard = 0
        stripTargetFoe.guardedPart = null
        b.coachCue = {
          kind: 'allStripped',
          heroId: leadCoachHero.id,
          text: `「三件衣衫全都脱光啦♥ 她已经彻底羞软无力，一鼓作气征服她吧！」`,
        }
        if (stripTargetFoe.hp > 0) {
          stripTargetFoe.broken = true
          stripTargetFoe.fullStun = true
          stripTargetFoe.popup = { text: `👗全褪臣服! (3/3)`, crit: true }
          stripTargetFoe.moan = stripTargetFoe.bossHero?.hitLine || `「呀啊♥ 三件全都滑下来了……浑身发软动不了啦……」`
        }
        b.log.unshift(`👗 衣衫尽褪！「${stripTargetFoe.name}」的【${kneadFinish.garment}】滑落（已脱 3/3 件），羞软无力彻底眩晕！`)
      } else {
        stripTargetFoe.guard = 100
        stripTargetFoe.guardTurnsLeft = stripTargetFoe.guardWindowMax || 2
        stripTargetFoe._skipGuardTick = true
        stripTargetFoe.activePart = openLeft[0]
        b.aimZone = STRIP_PARTS.find((p) => p.key === openLeft[0])?.aimKey || 'chest'
        stripTargetFoe.guardedPart = (b.stage?.id || 0) >= 3 && openLeft.length >= 2 ? openLeft[1] : null
        b.coachCue = {
          kind: 'aim',
          heroId: leadCoachHero.id,
          text: `「太棒啦♥ 成功褪去了她的【${kneadFinish.garment}】！小心她的羞怒催情雾，集火下一个部位继续扒光她！」`,
        }
        if (stripTargetFoe.hp > 0) {
          if ((b.stage?.id || 0) >= 3 && actor?.alive) {
            // 1/3、2/3 单部位被脱：不白送眩晕，女首领羞愤喷涌催情魔雾反扑出招女伴！
            const wasDamagedBefore = !!actor.damaged
            let shyHit = Math.max(18, Math.round(stripTargetFoe.atk * (strippedCnt >= 2 ? 0.40 : 0.32)))
            if (actor.shield > 0) {
              const abs = Math.min(actor.shield, shyHit)
              actor.shield -= abs
              shyHit -= abs
            }
            if (shyHit > 0) {
              actor.hp = Math.max(1, actor.hp - shyHit)
              actor.jiggle = true
              actor.popup = { text: `♥羞怒催情 -${shyHit}`, hurt: true }
            } else {
              actor.popup = { text: '🛡挡住羞怒雾!', heal: true }
            }
            actor.entangled = Math.max(actor.entangled || 0, 2)
            actor.lust = Math.min(100, actor.lust + 18)
            if (actor.hp / actor.maxHp < 0.68 || actor.lust >= 85) actor.damaged = true
            if (actor.damaged && !wasDamagedBefore && !actor.stripFlashed && actor.hero.stripArt && !b.lastAllyStrip) {
              actor.stripFlashed = true
              b.lastAllyStrip = { heroId: actor.id, hero: actor.hero, line: actor.hero.hitLine }
            }
            stripTargetFoe.attacked = true
            b.justShyCountered = {
              enemyIdx: kneadFinish.enemyIdx,
              allyIdx: actingSlotIdx,
              allyHeroId: actor.id,
              dmg: shyHit,
              strippedCnt,
            }
            stripTargetFoe.popup = { text: `👗褪去${kneadFinish.garment}! (${strippedCnt}/3) · 💢羞怒反扑`, crit: true }
            stripTargetFoe.moan = `「呀啊♥ 竟敢扯下我的${kneadFinish.garment}……尝尝羞怒催情雾吧！」`
            b.log.unshift(
              `👗 单部位褪衣 & 羞怒反扑！「${stripTargetFoe.name}」的【${kneadFinish.garment}】滑落（已脱 ${strippedCnt}/3），羞愤喷涌催情魔雾反击${actor.hero.name}（-${shyHit} · 附加【催情】）！`,
            )
          } else {
            stripTargetFoe.popup = { text: `👗褪去${kneadFinish.garment}! (${strippedCnt}/3)`, crit: true }
            stripTargetFoe.moan = stripTargetFoe.bossHero?.hitLine || `「呀啊♥ 不要……${kneadFinish.garment}滑下来了啦……」`
            b.log.unshift(`👗 单部位褪衣！「${stripTargetFoe.name}」的【${kneadFinish.garment}】被缓慢剥落（已脱 ${strippedCnt}/3 件）！`)
          }
        } else {
          b.log.unshift(`👗 单部位褪衣！「${stripTargetFoe.name}」的【${kneadFinish.garment}】被缓慢剥落（已脱 ${strippedCnt}/3 件）！`)
        }
      }
    } else if (b.interactiveStripMode && stripTargetFoe?.hasPartStrip && stripTargetFoe.hp > 0 && fxScope !== 'allies') {
      // 2) 若强行攻击女首领正用手护羞遮挡的部位 -> 立即遭到羞怒反攻并穿回一件衣服！
      const curPart = stripTargetFoe.activePart || 'chest'
      if (moveType !== 'ult' && moveType !== 'dualUlt' && stripTargetFoe.guardedPart && curPart === stripTargetFoe.guardedPart) {
        triggerRedressCounter(b, stripTargetFoe, 'guarded')
      } else if (!stripTargetFoe.strippedParts[curPart]) {
        const hitW = stripTargetFoe.weak.includes(h.element)
        const isPartyCombat = b.allies.filter((a) => a.alive).length >= 2
        const baseShred = isPartyCombat
          ? moveType === 'ult' || moveType === 'dualUlt'
            ? 44
            : moveType === 'skill'
              ? h.role === '破盾' || h.skill.kind === 'break'
                ? 38
                : 30
              : 20
          : moveType === 'ult' || moveType === 'dualUlt'
            ? 76
            : moveType === 'skill'
              ? h.role === '破盾' || h.skill.kind === 'break'
                ? 68
                : 56
              : 36
        const weakBonus = isPartyCombat ? (moveType === 'basic' ? 6 : 8) : 14
        const guardDrop = baseShred + (hitW ? weakBonus : 0)
        stripTargetFoe.guard = Math.max(10, Math.round((stripTargetFoe.guard ?? 100) - guardDrop))
        if (stripTargetFoe.guard <= 48 && stripTargetFoe.hp > 0) {
          const gName = stripTargetFoe.garmentNames?.[curPart] || '衣衫'
          const alreadySweet = stripTargetFoe.guard <= 25
          b.kneadState = {
            active: true,
            enemyIdx: primaryTargetIdx,
            part: curPart,
            garment: gName,
            sweetThreshold: 25,
            strokes: 0,
            readyForUlt: alreadySweet,
          }
          if (alreadySweet) actor.lust = 100
          stripTargetFoe.guardTurnsLeft = stripTargetFoe.guardWindowMax || 2
          enteredKneadNow = true
          b.coachCue = {
            kind: alreadySweet ? 'ult' : 'knead',
            heroId: leadCoachHero.id,
            text: alreadySweet ? leadCoachHero.coachLines.ult : leadCoachHero.coachLines.knead,
          }
          stripTargetFoe.popup = { text: `♥防备崩溃 ${stripTargetFoe.guard}%! 快偷袭揉捏!`, crit: true }
          b.log.unshift(`♥ 防备心降至 ${stripTargetFoe.guard}%！快趁现在按住「${stripTargetFoe.name}」的【${gName}】来回滑动揉捏！`)
        } else {
          stripTargetFoe.popup = {
            text: `${stripTargetFoe.popup?.text || `-${totalDealtDmg}`} · 防备-${guardDrop}%`,
            crit: !!stripTargetFoe.popup?.crit,
          }
        }
      }
    }

    const fx = {
      fxId: h.fxId,
      heroId: h.id,
      moveType,
      skillKind: moveType === 'skill' ? h.skill.kind : moveType === 'ult' ? h.ult.kind : moveType,
      fxKind,
      element: h.element,
      elemColor: (ELEM_META[h.element] || ELEM_META.火).color,
      scope: fxScope,
      targetIdx: primaryTargetIdx,
      actorIdx: actingSlotIdx,
      assistIdx: b.lastChain?.assistIdx ?? -1,
      brokeIndices: [...b.lastBrokeIndices],
      shake: b.shake,
      crit: anyCrit,
      overdrive: usedOverdrive,
      hits: hitCount,
      totalDmg: totalDealtDmg,
      combo: b.combo,
      orbDrop: b.lastOrbDrop,
      chain: b.lastChain,
      reactions: [...(b.lastReactions || [])],
      phaseAwakened: !!b.lastPhaseAwaken,
    }

    if (b.enemies.every((e) => e.hp <= 0)) {
      b.kneadState = null
      b.phase = 'win'
      b.log.unshift(`✦ 讨伐凯旋！「${b.stage.name}」敌阵已被彻底击溃！`)
      return {
        ok: true,
        cutin: b.cutin,
        fx,
        chain: b.lastChain,
        interrupted: !!b.lastInterrupt,
        actorHero: h,
        bossStripped: !!b.lastBossStrip,
        justStrippedPart: b.justStrippedPart,
        justRedressedPart: b.justRedressedPart,
        shyCountered: b.justShyCountered,
        enteredKnead: false,
        enemyTurnHit: false,
        enemyTurnPending: false,
      }
    }

    // 进入【偷袭揉捏】窗口时暂不结束当前女伴回合，让玩家直接滑动揉捏并在同一拍顺畅接出【绝顶褪衣大招】！
    if (enteredKneadNow && b.kneadState?.active) {
      return {
        ok: true,
        cutin: b.cutin,
        fx,
        chain: b.lastChain,
        interrupted: !!b.lastInterrupt,
        actorHero: h,
        bossStripped: !!b.lastBossStrip,
        justStrippedPart: b.justStrippedPart,
        justRedressedPart: b.justRedressedPart,
        shyCountered: b.justShyCountered,
        enteredKnead: true,
        enemyTurnHit: false,
        enemyTurnPending: false,
      }
    }

    actor.acted = true
    const nextIdx = pickNextAllyIndex(b, false)
    let enemyTurnHit = false
    let enemyTurnPending = false
    if (nextIdx >= 0) {
      b.activeIdx = nextIdx
    } else if (opts.deferEnemyTurn && b.enemies.some((e) => e.hp > 0 && !e.broken)) {
      b.enemyTurnPending = true
      enemyTurnPending = true
    } else {
      enemyTurnHit = !!runEnemyTurn(b)
    }
    return {
      ok: true,
      cutin: b.cutin,
      fx,
      chain: b.lastChain,
      interrupted: !!b.lastInterrupt,
      actorHero: h,
      bossStripped: !!b.lastBossStrip,
      justStrippedPart: b.justStrippedPart,
      justRedressedPart: b.justRedressedPart,
      shyCountered: b.justShyCountered,
      enteredKnead: false,
      enemyTurnHit,
      enemyTurnPending,
    }
  }

  // 计算本场战斗 MVP 女伴与全队三姝输出/疗盾/破盾/合欢反应贡献排行
  function computeBattleMvp(b) {
    if (!b || !Array.isArray(b.allies) || !b.allies.length) return null
    const rawRows = b.allies.map((a) => {
      const st = a.stats || { dmgDealt: 0, shieldsBroken: 0, reactions: 0, supportDone: 0 }
      const score = Math.round(st.dmgDealt + st.supportDone * 0.95 + st.shieldsBroken * 260 + st.reactions * 320 + (a.alive ? 120 : 0))
      return {
        id: a.id,
        hero: a.hero,
        alive: a.alive,
        dmgDealt: st.dmgDealt || 0,
        supportDone: st.supportDone || 0,
        shieldsBroken: st.shieldsBroken || 0,
        reactions: st.reactions || 0,
        score,
      }
    })
    const sorted = [...rawRows].sort((x, y) => y.score - x.score || y.dmgDealt - x.dmgDealt)
    const mvp = sorted[0] || rawRows[0]
    const maxScore = Math.max(1, mvp?.score || 1)
    const rows = rawRows.map((r) => ({
      ...r,
      isMvp: r.id === mvp.id,
      barPct: Math.max(12, Math.min(100, Math.round((r.score / maxScore) * 100))),
    }))
    return {
      mvpId: mvp.id,
      mvpHero: mvp.hero,
      rows,
    }
  }

  function autoPickMove(b) {
    const actor = b.allies[b.activeIdx]
    if (!actor || !actor.alive) return 'basic'
    const anyEntangled = b.allies.some((a) => a.alive && (a.entangled || 0) > 0)
    const seduceIncoming = b.enemies.some((e) => e.hp > 0 && !e.broken && e.intent?.key === 'seduce')
    if (!b.cmdUsedThisRound) {
      const hurt = b.allies.some((a) => a.alive && a.hp / a.maxHp < 0.72)
      const needCleanse = anyEntangled && seduceIncoming
      const heavyCharging = b.enemies.some((e) => e.hp > 0 && !e.broken && e.intent?.key === 'heavy' && e.toughness <= 2)
      const dualSetupIdx = actor.lust >= 100 ? b.allies.findIndex((a, i) => a.alive && i !== b.activeIdx && a.lust >= 65 && a.lust < 100) : -1
      const order = raidRule('commander', {
        hurt, needCleanse, heavyCharging, dualSetupIdx, ready:actor.lust >= 65 && actor.lust < 100, cooldown:b.cmdCd
      }, d => {
        if ((d.hurt || d.needCleanse) && !d.cooldown.nectar) return 'nectar'
        if (d.dualSetupIdx >= 0 && !d.cooldown.caress) return 'caress'
        if (d.heavyCharging && !d.cooldown.incense) return 'incense'
        if (d.ready && !d.cooldown.caress) return 'caress'
        return !d.cooldown.incense ? 'incense' : 'hold'
      })
      if (order !== 'hold') commanderAct(b, order, order === 'caress' ? dualSetupIdx : null)
    }
    const livingEnemies = b.enemies.map((e,i) => ({
      idx:i, hp:e.hp, exposed:e.broken, front:e.slot==='vanguard', heavy:e.intent?.key==='heavy',
      weak:e.weak.includes(actor.hero.element)
    })).filter(e=>e.hp>0)
    if (livingEnemies.length > 1) {
      b.targetIdx = raidRule('focus', {
        enemies:livingEnemies, skill:actor.hero.skill.kind, ready:actor.lust>=100, atk:actor.atk, target:b.targetIdx
      }, d => {
        const charged = d.enemies.find(e=>!e.exposed && e.heavy)
        if (charged && (charged.weak || d.skill === 'break' || d.ready)) return charged.idx
        const guard = d.enemies.find(e=>e.front && !e.exposed)
        if (guard && d.skill !== 'aoe') return guard.idx
        return d.enemies.find(e=>e.front && e.hp <= d.atk*2.6)?.idx
          ?? d.enemies.find(e=>!e.exposed && e.weak)?.idx ?? d.target
      })
    }
    // AI 智能切换三部位战术瞄准与绯欲燃魂增幅
    const foeNow = b.enemy
    if (foeNow) {
      if (b.interactiveStripMode && foeNow.hasPartStrip) {
        const safePart = nextUnstrippedPart(foeNow, true)
        if (safePart && foeNow.activePart !== safePart) selectBodyPart(b, safePart, b.targetIdx)
      } else if (!foeNow.broken && foeNow.intent?.key === 'heavy') b.aimZone = 'core'
      else if (b.allies.some((a) => a.alive && a.hp / a.maxHp < 0.72) && (foeNow.weakened || 0) === 0) b.aimZone = 'limb'
      else if ((foeNow.vuln || 0) === 0 || actor.lust < 85) b.aimZone = 'chest'
      else b.aimZone = 'core'
    }
    const pick = raidRule('auto', {
      dual:!!findDualUltPartner(b), ready:actor.lust >= 100, skill:actor.hero.skill.kind, sp:b.sp,
      cleanse:anyEntangled && seduceIncoming, hurt:b.allies.some(a=>a.alive && a.hp/a.maxHp<0.80),
      urgent:b.allies.some(a=>a.alive && a.hp/a.maxHp<0.66), shield:b.allies.every(a=>a.shield<140),
      multi:livingEnemies.length>1, react:!!foeNow?.elemMark && foeNow.elemMark!==actor.hero.element,
      weak:!!foeNow?.weak.includes(actor.hero.element)
    }, d => {
      if (d.dual) return 'dualUlt'
      if (d.skill === 'heal' && d.sp && (d.cleanse || d.urgent)) return 'skill'
      if (d.ready) return 'ult'
      if (!d.sp) return 'basic'
      if (d.skill === 'heal') return d.hurt || d.cleanse ? 'skill' : 'basic'
      if (d.skill === 'shield') return d.shield ? 'skill' : 'basic'
      return d.skill === 'aoe' && d.multi || d.react || d.sp >= 2 || d.weak || d.skill === 'break' ? 'skill' : 'basic'
    })
    if (actor.lust < 100 && b.sp >= 3) b.overdrive = true
    return pick
  }

  // 三部位敏感揉捏台词（好感 ≥ 3 解锁微醺深触进阶台词）
  function touchLineFor(hero, zone, bond = 0) {
    const z = zone === 'chest' ? 0 : zone === 'waist' ? 1 : 2
    if (bond >= 3) {
      const deepMap = {
        1: [
          '「哈啊……晶扣已经被团长揉开了，紫纱滑下来了啦……今晚随你怎么亲♥」',
          '「手掌贴在裸背上好烫……腰都软得站不住了，快抱我去露台软榻♥」',
          '「白丝都被你摩挲得湿热了……双腿缠紧你了哦，今晚不许拔出来♥」',
        ],
        2: [
          '「唔嗯♥ 隔着湿透的白纱含住那里的话……祭司真的要彻底坏掉了……」',
          '「珍珠腰链断在团长手里了……整具身子都在为你发烫发抖♥」',
          '「私汤水声都盖不住人家的喘息了……把腿分开些，离团长再近一点♥」',
        ],
        3: [
          '「喵呜♥ 红蕾丝扣子被团长挑开啦，心跳快得尾巴都缠紧你小腿了～」',
          '「别一直挠腰窝和尾巴根嘛……狐狸浑身酥麻得快化成一滩水了♥」',
          '「黑丝吊带都滑到大腿根了……今晚让狐狸坐在团长身上领赏好不好♥」',
        ],
        4: [
          '「唔……竟敢把赤龙女王揉到喘不上气……今晚龙榻上本王定要骑到你求饶♥」',
          '「金链都系在你手腕上了，掌心再往下滑一点……本王准你放肆到底♥」',
          '「黑丝腿环都被你褪到脚踝了……还不快压上来侍奉本王♥！」',
        ],
      }
      if (deepMap[hero.id]) return deepMap[hero.id][z]
      return [
        `「哈啊♥ ${hero.name}胸口的蕾丝都被团长揉开了……烫得受不了，今晚彻底交给你♥」`,
        `「唔嗯……被团长搂紧纤腰一蹭，${hero.name}双腿都软得站不住了♥」`,
        `「丝袜大腿根最敏感了啦……${hero.name}今晚彻夜缠在团长腰上侍寝好不好♥」`,
      ][z]
    }
    const map = {
      1: [
        '「唔嗯……刚打完仗胸口还在起伏呢，别隔着紫纱揉那枚晶扣……」',
        '「裸背的系带都被你勾开了……团长手心这么烫，今晚不许走。」',
        '「白丝大腿还热乎乎的……喜欢的话，今晚盘在你腰上好不好♥」',
      ],
      2: [
        '「呀……水珠还挂在胸口呢，被团长一按，整个人都化掉了……」',
        '「腰上的珍珠链一碰就发颤……祭司今晚彻底破戒侍奉你……」',
        '「湿滑的大腿夹紧你的手了哦……今晚私汤里随你摆布♥」',
      ],
      3: [
        '「呜喵！红蕾丝胸衣太薄了，指尖蹭得狐狸浑身发软～」',
        '「腰窝的金铃被团长拨响啦！尾巴根一阵阵发麻……」',
        '「吊带黑丝边缘最敏感了……今晚狐狸用双腿缠着你领赏♥」',
      ],
      4: [
        '「哼，敢揉赤龙女王的胸衣？今晚龙榻上不把你榨干可不算完……」',
        '「掌心还挺烫……再往本王腰下寸许试试，今晚别想出这扇门。」',
        '「眼神都黏在本王的黑丝长腿上了？过来，亲自替本王一寸寸褪下来♥」',
      ],
    }
    if (map[hero.id]) return map[hero.id][z]
    return [
      `「唔嗯……${hero.name}胸口的衣襟都被团长揉乱了，心跳快得停不下来……」`,
      `「呀……手指贴在${hero.name}纤腰上好烫，今晚关起门任凭团长抱紧疼爱♥」`,
      `「丝袜大腿被摩挲得直发颤……${hero.name}今晚只能乖乖留下来侍寝了♥」`,
    ][z]
  }

  // 全屏烛光侍寝 & 声线试听：快感敏锐度达 80%–100% 潮红绝顶时的羞耻告白台词
  function climaxLineFor(hero) {
    const special = {
      1: '「哈啊……不行了♥ 紫弦全身都在发抖……裸背和腰窝都被团长弄得滚烫，今晚射多少次都接住你♥！」',
      2: '「呜嗯♥ 圣泉和身子一起潮涌出来了……祭司已经彻底湿透了，抱紧我别松手♥！」',
      3: '「喵啊♥ 尾巴根麻到脑子里一片空白啦……狐狸彻底认输了，整晚都骑在团长怀里侍寝♥！」',
      4: '「哈啊……本王居然在你掌心里颤成这样……闭嘴，快压上来把赤龙女王彻底填满♥！」',
      9: '「嗯哼♥ 连深渊魅魔都被团长揉到高潮失神了……双腿锁紧你了，天亮前休想逃出本宫软榻♥！」',
      10: '「啊……血月女伯爵的矜持全被你顶碎了……咬住本爵锁骨，再深一点赐予我吧♥！」',
      11: '「哈啊♥ 纯白头纱都沾满热汗了……炽天使今晚为你彻底堕落，把一切都灌进我身体里吧♥！」',
      12: '「呀啊♥ 女仆长蕾丝围裙都湿透了……主人轻一点，薇薇安腿软得跪不住啦♥！」',
      13: '「唔嗯♥ 面纱掉了、腰链也散了……舞姬整具滚烫的身子都在缠着团长求欢呢♥！」',
      14: '「哈啊……雪乃的冰肌全化成热泉了……再抱紧些，剑姬今夜只为你一个人绽放♥！」',
      15: '「嗯啊♥ 花魁的束胸红绳彻底绷断了……团长好坏，把椿弄得满脸潮红喘不过气了♥！」',
      16: '「哈啊♥ 海盗船长居然被团长揉到浑身发软……大衣和皮靴都不脱了，今晚就在船长室骑在你怀里摇到天亮♥！」',
    }
    return special[hero.id] || `「哈啊♥ 不行了……${hero.name}整具身子都被团长揉到酥麻潮红，今晚彻底融化在你怀里侍寝到天亮♥！」`
  }

  // ================== 部门立项评审一键验收控制台 ==================
  function lootPlan(stage,first,cs,owned) {
    const p={outfit:stage.unlockOutfit?.art||'',video:stage.unlockVideo?.key||'',gift:stage.giftHero||0,
      first,owned,outfits:cs.outfits,videos:cs.videos}
    return stars('loot',p) ?? {
      outfit:!!p.outfit && !p.outfits.includes(p.outfit),
      video:!!p.video && !p.videos.includes(p.video),
      hero:!!(first && p.gift && !owned.includes(p.gift))}
  }

  function rewardPlan(p) {
    const decision=stars('victory',p)
    if(decision) return decision
    const first=!p.abyss&&!p.cleared.includes(p.id), repeat=!p.abyss&&!first
    return {first,tickets:(repeat?1:p.tickets)+(p.abyss?p.bonusTickets:0),
      gainXp:Math.round((repeat?Math.round(p.xp*.5):p.xp)*(p.hard?1.5:1)*(p.abyss?p.mult:1)),
      gainBond:(p.abyss?2:first?3:1)+Number(p.hard),
      gainGifts:(p.abyss?3+p.bonusGifts:repeat?1:p.boss?3:2)+Number(p.hard),
      earnedStars:1+Number(p.alive)+Number(p.round<=9)}
  }
  function applyReviewAction(actionKey, st, cs) {
    if (actionKey === 'gift-pulls') {
      st.pool.tickets = (st.pool.tickets || 0) + 50
      cs.gifts = (cs.gifts || 0) + 20
      saveState(cs)
      return { tab: 'gacha', msg: '✦ 已注入 +50 封契约信与 +20 瓶催情绯香！' }
    }
    if (actionKey === 'boss-burst') {
      cs.reviewUnlocked = true
      cs.crusadeRoster ||= []
      for (const id of [4, 3, 11]) {
        if (!cs.crusadeRoster.includes(id)) cs.crusadeRoster.push(id)
        if (id <= 8 && !st.pool.owned.includes(id)) st.pool.owned.push(id)
        else if (id > 8 && !cs.owned.includes(id)) cs.owned.push(id)
        while (heroLevel(st, cs, id) < 12) addHeroProgress(st, cs, id, 100, 1)
      }
      cs.squad = [4, 3, 11]
      cs.starterId = cs.starterId || 18
      for (let sid = 1; sid <= 8; sid++) if (!cs.cleared.includes(sid)) cs.cleared.push(sid)
      for (const rid of ['crimson_goblet', 'jade_bell', 'fallen_halo']) {
        if (!cs.relics.includes(rid)) cs.relics.push(rid)
      }
      equipRelic(st, cs, 4, 'crimson_goblet')
      equipRelic(st, cs, 3, 'jade_bell')
      equipRelic(st, cs, 11, 'fallen_halo')
      saveState(cs)
      return { tab: 'battle', bootAction: 'bossBurst', msg: '🔥 已直入 3-3 血月女伯爵脱衣实战！出 1 招即可打入【滑动揉捏 → 绝顶大招缓慢脱去单部位衣衫】！' }
    }
    if (actionKey === 'unlock-all') {
      cs.reviewUnlocked = true
      cs.starterId = cs.starterId || 18
      cs.crusadeRoster = Array.from({ length: 20 }, (_, i) => i + 1)
      for (let id = 1; id <= 20; id++) {
        if (id <= 8) {
          if (!st.pool.owned.includes(id)) st.pool.owned.push(id)
        } else if (!cs.owned.includes(id)) {
          cs.owned.push(id)
        }
        while (heroLevel(st, cs, id) < 15) addHeroProgress(st, cs, id, 100, 0)
        while (heroBond(st, cs, id) < 22) addHeroProgress(st, cs, id, 0, 5)
      }
      cs.commanderXp = Math.max(cs.commanderXp, 2400)
      cs.cleared = STAGES.map((s) => s.id)
      cs.stars = Object.fromEntries(STAGES.map((s) => [s.id, 3]))
      cs.outfits = [...ALL_BOUDOIR_ARTS]
      cs.videos = ['v1', 'v2', 'v3', 'v4', 'v5', 'v6']
      cs.relics = CRUSADE_RELICS.map((r) => r.id)
      cs.tamedBosses = STAGES.filter((s) => s.surrender).map((s) => s.id)
      cs.gifts = Math.max(cs.gifts || 0, 25)
      st.pool.tickets = Math.max(st.pool.tickets || 0, 30)
      autoBestSquad(st, cs)
      saveState(cs)
      return { tab: 'harem', msg: '♥ 已一键全满配：20 位群芳、12 套褪衣 CG、6 段侍寝视频与 25 篇臣服夜话全部解锁！' }
    }
    return null
  }

  function openReviewConsole(opts) {
    const { st, dialog } = opts
    const cs = JSON.parse(JSON.stringify(loadState()))
    syncUnlockedRelics(st, cs)
    const ownedCount = shouldBootOnboarding(st) ? 0 : allOwnedIds(st, cs).length
    const surrenderStagesList = STAGES.filter((s) => s.surrender)
    const openSurrenders = surrenderStagesList.filter((s) => cs.cleared.includes(s.id) || cs.tamedBosses?.includes(s.id)).length
    const html = `<div class="cr-rv-console">
      <p class="cr-rv-lead">选择体验场景后进入临时副本。刷新页面或退出试演即可恢复正式进度。</p>
      <div class="cr-rv-metrics">
        <span>已结契群芳 <b>${ownedCount}/20</b></span>
        <span>主线讨伐 <b>${cs.cleared.length}/12</b></span>
        <span>情趣秘饰 <b>${cs.relics.length}/${CRUSADE_RELICS.length}</b></span>
        <span>闺房褪衣 CG <b>${cs.outfits.length}/${ALL_BOUDOIR_ARTS.length}</b></span>
        <span>臣服与夜话 <b>${openSurrenders + ownedCount}/${surrenderStagesList.length + 20}</b></span>
        <span>侍寝视频 <b>${cs.videos.length}/6</b></span>
      </div>
      <div class="cr-rv-grid">
        <button type="button" class="cr-rv-btn is-gold" data-rv="gift-pulls">
          <strong>✦ 注入 50 连抽 + 20 瓶催情绯香</strong>
          <span>跳转祈愿池，实测十连星轨流星演出、UR 女皇缔约特写与保底机制。</span>
        </button>
        <button type="button" class="cr-rv-btn is-crimson" data-rv="boss-burst">
          <strong>🔥 直入女首领「部位揉捏单件脱衣」实战 (3-3)</strong>
          <span>配齐 Lv.12 豪华小队直面血月女伯爵：出 1 招破防 → 按住滑动屏幕揉捏 → 释放大招缓慢脱去单部位衣衫！</span>
        </button>
        <button type="button" class="cr-rv-btn is-plum" data-rv="unlock-all">
          <strong>♥ 一键全满配 (20 群芳 + 12 CG + 6 视频 + 25 夜话)</strong>
          <span>全解锁原神式角色侍寝舞台、12 套双形态褪衣 CG、6 段实机 MP4 视频与全员臣服夜话。</span>
        </button>
        <button type="button" class="cr-rv-btn" data-rv="go-gallery">
          <strong>🎞️ 直达春宵回想馆 (四分类总览)</strong>
          <span>一屏检阅 6 幕实机动态侍寝视频、12 套 UR/SSR 闺房 CG、女皇臣服调教与裂隙妖姬图鉴。</span>
        </button>
        <button type="button" class="cr-rv-btn" data-rv="go-studio">
          <strong>👗 检阅 3D 实时光影试衣间</strong>
          <span>进入 WebGL 实时渲染 3D 试衣间，检视丝绸材质光照、镜头推拉与留影交互扩展能力。</span>
        </button>
        <button type="button" class="cr-rv-btn" data-rv="reset-ftue">
          <strong>🌱 一键重置回「新手 3 选 1 初始宝贝」开局</strong>
          <span>只重置临时进度，正式存档保持不变。</span>
        </button>
      </div>
    </div>`
    dialog('星港试演', html, 'wide cr-review-dialog')
    const box = document.querySelector('.cr-rv-console')
    if (!box) return
    box.onclick = (e) => {
      const btn = e.target.closest('[data-rv]')
      if (!btn) return
      opts.preview?.(btn.dataset.rv)
    }
  }

  // ================== 界面渲染与交互控制器 ==================
  function renderParryHeart(state) {
    return `<div class="cr-parry-overlay" role="dialog" aria-label="敌方高危杀招魅影弹反">
      <button type="button" class="cr-parry-btn" data-cr="parry-now" aria-keyshortcuts="Space">
        <span class="cr-parry-threat"><b>${state.attackerName}</b><span>${state.intentLabel}</span></span>
        <svg class="cr-parry-heart" viewBox="0 0 280 248" fill="none" aria-hidden="true">
          <defs>
            <radialGradient id="cr-heart-gem" cx=".5" cy=".65" r=".66">
              <stop stop-color="#210f29"/><stop offset=".62" stop-color="#591335"/>
              <stop offset=".88" stop-color="#b93560"/><stop offset="1" stop-color="#ff99a2"/>
            </radialGradient>
            <path id="cr-heart-edge" pathLength="200" d="M140 46C100 -4 14 14 14 83C14 145 96 196 140 232C184 196 266 145 266 83C266 14 180 -4 140 46Z"/>
            <path id="cr-heart-star" d="M0 -12Q1 -2 8 0Q1 2 0 12Q-1 2 -8 0Q-1 -2 0 -12Z"/>
          </defs>
          <use href="#cr-heart-edge" fill="url(#cr-heart-gem)" stroke="#320e2d" stroke-width="10"/>
          <use href="#cr-heart-edge" class="cr-parry-rim" stroke="#ffafba" stroke-opacity=".48" stroke-width="3"/>
          <use href="#cr-heart-edge" transform="translate(11.2 9.6) scale(.92)" stroke="#ffdeb0" stroke-opacity=".6"/>
          <use href="#cr-heart-edge" class="cr-parry-progress" stroke="currentColor" stroke-width="5"/>
          <g fill="currentColor">
            <use href="#cr-heart-star" x="140" y="46"/>
            <use href="#cr-heart-star" x="140" y="231"/>
            <use href="#cr-heart-star" transform="translate(54 90) scale(.55)"/>
            <use href="#cr-heart-star" transform="translate(226 90) scale(.55)"/>
          </g>
        </svg>
        <strong>魅影弹反</strong>
        <span class="cr-parry-cue">等待变金</span>
        <kbd>点击 / 空格</kbd>
      </button>
    </div>`
  }

  function syncParryHeart(button, state) {
    const edge = button.querySelector('.cr-parry-progress')
    const cue = button.querySelector('.cr-parry-cue')
    function tick() {
      if (!button.isConnected) return
      const ratio = (parryNow() - state.startedAt) / state.durationMs
      const timing = parryTiming(ratio)
      if (button.dataset.grade !== timing.grade || cue.textContent !== timing.cue) {
        button.dataset.grade = timing.grade
        cue.textContent = timing.cue
      }
      // Two equal halves drain from the notch to the tip. Re-rendering never resets the clock.
      const used = Math.min(1, Math.max(0, ratio)) * 100
      edge.setAttribute('stroke-dasharray', `${200 - 2 * used} 200`)
      edge.setAttribute('stroke-dashoffset', -used)
      if (ratio < 1) requestAnimationFrame(tick)
    }
    tick()
  }

  // Keep the original slot for targeting effects, without the live card's controls or buffs.
  function renderFallenAlly(a, idx, portrait, justFell) {
    const h = a.hero
    return `<div class="cr-ally-unit pos-${idx} is-ko${justFell ? ' is-falling' : ''}${justFell && a.jiggle ? ' is-jiggling' : ''}"
                 role="group" aria-label="${h.full}，阵亡" style="--stagger:${idx}">
      <div class="cr-unit-art">
        <img src="${portrait}" alt="" decoding="async">
        <span class="cr-unit-elem"><i>${h.rank}</i> ${h.element}·${h.role} <small>Lv.${a.lv}</small></span>
        <div class="cr-ko-veil" aria-hidden="true">
          <svg class="cr-ko-cracks" viewBox="0 0 200 360" preserveAspectRatio="none" fill="currentColor">
            <path d="M0 52 34 83 26 88 63 112 22 89 30 83 0 58ZM32 83 45 68 48 48 48 68ZM24 89 20 113 3 132 19 112Z"/>
            <path d="M200 302 156 272 161 259 126 240 165 258 160 271 200 296ZM158 272 126 284 112 306 124 283ZM163 259 181 240 184 224 183 241Z"/>
          </svg>
          <div class="cr-ko-seal">
            <svg viewBox="0 0 108 82" fill="currentColor" class="cr-ko-crest">
              <circle cx="54" cy="43" r="33" fill="#140f1e" fill-opacity=".83" stroke="#d7af83" stroke-width="1.3"/>
              <circle cx="54" cy="43" r="29" fill="none" stroke="#966556" stroke-width="1"/>
              <g stroke="#221523" stroke-width="1.6" stroke-linejoin="round" fill="#d4af84">
                <path d="M5 7 19 12 83 64 87 59 90 61 87 67 99 74 95 79 83 71 77 77 74 74 79 68 13 18Z"/>
                <path d="M103 7 89 12 25 64 21 59 18 61 21 67 9 74 13 79 25 71 31 77 34 74 29 68 95 18Z"/>
              </g>
              <path d="M54 0 57 7 64 10 57 13 54 20 51 13 44 10 51 7Z"/>
              <path fill-rule="evenodd" stroke="#271622" stroke-width="2" stroke-linejoin="round"
                d="M54 20C39 20 29 30 31 43L35 50 34 57 42 60 44 68 64 68 66 60 74 57 73 50 77 43C79 30 69 20 54 20Z
                   M38 40Q35 55 46 51Q51 49 51 45ZM70 40Q73 55 62 51Q57 49 57 45ZM54 51 50 58 54 57 58 58Z"/>
              <path d="M49 62V69M54 61V69M59 62V69" stroke="#271622" stroke-width="2.5"/>
            </svg>
            <strong>阵亡</strong>
          </div>
        </div>
        ${justFell && a.popup ? `<b class="cr-float-num is-hurt">${a.popup.text}</b>` : ''}
        <div class="cr-unit-bars">
          <div class="cr-uname"><b>${h.name}</b><span>0<i class="cr-hp-max">/${a.maxHp}</i></span></div>
          <div class="cr-hbar"></div>
        </div>
      </div>
    </div>`
  }

  function mount(el, ctx) {
    const { st, asset, save, sfx, toast, initialTab = 'stages', bootAction = null } = ctx
    const cs = loadState()
    normalizeSquad(st, cs)
    saveState(cs)

    let tab = initialTab === 'onboarding' && !shouldBootOnboarding(st) ? 'stages' : initialTab
    let selectedChapter = 0
    let showAbyssPanel = false
    let kneadTravel = 0
    let lastKneadPt = null
    let lastKneadMoanTs = 0
    let kneadHolding = false
    let battle = null
    let autoMode = false
    let speedMul = 1 // 1× 常速 / 2× 疾速 / 3× 极速（借鉴《星契回廊》三档倍速）
    let autoTimer = null
    let cutinTimer = null
    let shakeTimer = null
    let gachaTimer = null
    let introTimer = null
    let parryTimer = null
    let orbTimer = null
    let battleIntro = null // { isBoss, code, name, chapterName, weak } 开战全屏拔刀遭遇过场动画
    let parryState = null // { durationMs, attackerName, intentLabel, isHeavy } 敌军出手实时魅影弹反窗口
    let activeOrb = null // { kind: 'lust' | 'sp', enemyIdx } 战场震落可拾取绯欲魂珠
    let prevEnemyHpPct = {}
    let prevAllyHpPct = {}
    let activeCutin = null
    let activeVideoModal = null
    let activePreludeStage = null // 战前挑逗战术抉择剧情层
    let activeSurrender = null // { stage, pickedIdx } 女皇战后臣服调教剧情层
    let activeTryst = null // { heroId, pickedIdx, firstClear } 20角色专属闺房侍寝小剧场
    let victoryReport = null
    let pullResults = null
    let gachaCeremony = null // { bestRank, spotlightHero, showStrip }
    let inspectedHeroId = cs.squad[0] || 1
    let haremStripped = false
    let haremFullscreen = false
    let haremSubTab = 'intimate'
    let showHaremDrawer = false
    let haremAvatarScrollLeft = 0
    let galleryTab = 'videos'
    let showPoolPreview = false
    let haremTouchQuote = ''
    let roleFilter = 'all'
    const pleasureByHero = {}
    let auditionStep = 0
    const fxTimers = new Set()

    function scheduleFx(fn, ms) {
      const tid = setTimeout(() => {
        fxTimers.delete(tid)
        fn()
      }, ms)
      fxTimers.add(tid)
      return tid
    }

    function clearFxTimers() {
      for (const tid of fxTimers) clearTimeout(tid)
      fxTimers.clear()
    }

    // ================== 60fps 全视口电影级二次元程序化 Canvas 战斗特效引擎 ==================
    // 零 shadowBlur 预烘焙辉光精灵 + 加法混合多层霓虹渲染（软件/高分屏 100% 满帧无卡顿）：
    // 涵盖五属性专属终结异象（龙炎螺旋阵 / 沧澜潮汐莲 / 千樱真空刃 / 圣裁天罚剑 / 绯月荆棘链）、
    // 全队圣莲极光治愈幕、水晶蜂巢圣盾徽章、敌军裂爪/绯雾/魔雷/魅惑榨取及二阶狂暴觉醒震波！
    let fxCanvas = null
    let fxCtx2d = null
    let particleRaf = 0
    let lastParticleTs = 0
    const particles = []
    const shockwaves = []
    const cinematics = []
    const glowSprites = new Map()

    const ELEM_PALETTES = {
      火: { main: '#ff5e3a', sub: '#ffb84d', core: '#fff8dc', deep: '#d91656', kind: 'fire' },
      水: { main: '#4ce8ff', sub: '#82ffc8', core: '#f0ffff', deep: '#1b6ca8', kind: 'water' },
      风: { main: '#6dffb8', sub: '#ff9ec8', core: '#f4fff9', deep: '#199e78', kind: 'wind' },
      月: { main: '#c68cff', sub: '#ff66b2', core: '#fdf0ff', deep: '#6a1bb8', kind: 'moon' },
      光: { main: '#ffe074', sub: '#fff3b8', core: '#ffffff', deep: '#e08e26', kind: 'light' },
    }

    function paletteOfElem(elem, fallbackColor = '#ff5d9e') {
      return ELEM_PALETTES[elem] || { main: fallbackColor, sub: '#ffe494', core: '#ffffff', deep: '#9e1956', kind: 'moon' }
    }

    function getGlowSprite(hexColor = '#ff5d9e') {
      if (typeof document === 'undefined') return null
      const key = String(hexColor).slice(0, 7)
      let spr = glowSprites.get(key)
      if (spr) return spr
      spr = document.createElement('canvas')
      spr.width = 64
      spr.height = 64
      const g = spr.getContext('2d')
      if (g) {
        const rg = g.createRadialGradient(32, 32, 1.2, 32, 32, 31)
        rg.addColorStop(0, '#ffffff')
        rg.addColorStop(0.22, key + 'e6')
        rg.addColorStop(0.55, key + '54')
        rg.addColorStop(1, key + '00')
        g.fillStyle = rg
        g.fillRect(0, 0, 64, 64)
      }
      if (glowSprites.size > 32) glowSprites.clear()
      glowSprites.set(key, spr)
      return spr
    }

    function drawGlow(c, x, y, radius, color, alpha = 1) {
      if (radius <= 0.5 || alpha <= 0.01) return
      const spr = getGlowSprite(color)
      if (!spr) return
      const prev = c.globalAlpha
      c.globalAlpha = Math.max(0, Math.min(1, prev * alpha))
      c.drawImage(spr, x - radius, y - radius, radius * 2, radius * 2)
      c.globalAlpha = prev
    }

    function strokeAdditive(c, color, lw, baseAlpha = 1, hotCore = true) {
      const prev = c.globalAlpha
      c.strokeStyle = color
      c.globalAlpha = Math.max(0, Math.min(1, prev * baseAlpha * 0.28))
      c.lineWidth = lw * 2.75
      c.stroke()
      c.globalAlpha = Math.max(0, Math.min(1, prev * baseAlpha * 0.92))
      c.lineWidth = lw
      c.stroke()
      if (hotCore) {
        c.strokeStyle = '#ffffff'
        c.globalAlpha = Math.max(0, Math.min(1, prev * baseAlpha * 0.85))
        c.lineWidth = Math.max(0.9, lw * 0.36)
        c.stroke()
      }
      c.globalAlpha = prev
    }

    function ensureFxCanvas() {
      if (typeof document === 'undefined') return null
      if (!fxCanvas || !fxCanvas.isConnected) {
        fxCanvas = document.createElement('canvas')
        fxCanvas.className = 'cr-fx-canvas'
        fxCanvas.setAttribute('aria-hidden', 'true')
        document.body.appendChild(fxCanvas)
        fxCtx2d = fxCanvas.getContext('2d')
      }
      const dpr = Math.min(1.75, window.devicePixelRatio || 1)
      const w = window.innerWidth || 1280
      const h = window.innerHeight || 800
      if (fxCanvas.width !== Math.round(w * dpr) || fxCanvas.height !== Math.round(h * dpr)) {
        fxCanvas.width = Math.round(w * dpr)
        fxCanvas.height = Math.round(h * dpr)
        fxCtx2d?.setTransform(dpr, 0, 0, dpr, 0, 0)
      }
      return fxCtx2d
    }

    function clearParticles() {
      particles.length = 0
      shockwaves.length = 0
      cinematics.length = 0
      if (particleRaf) {
        cancelAnimationFrame(particleRaf)
        particleRaf = 0
      }
      if (fxCtx2d && fxCanvas) {
        fxCtx2d.clearRect(0, 0, fxCanvas.width, fxCanvas.height)
      }
    }

    function destroyFxCanvas() {
      clearParticles()
      glowSprites.clear()
      if (fxCanvas) {
        fxCanvas.remove()
        fxCanvas = null
        fxCtx2d = null
      }
    }

    function pushParticle(p) {
      if (particles.length >= 420) particles.splice(0, 28)
      particles.push(p)
    }

    function kickParticleLoop() {
      if (particleRaf || typeof requestAnimationFrame === 'undefined') return
      lastParticleTs = performance.now()
      particleRaf = requestAnimationFrame(tickParticles)
    }

    // 绘制电影级程序化几何实体（零 shadowBlur，纯多层加法辉光 + 五属性专属终结异象 + 敌方招式异象）
    function drawCinematicEntity(c, ent, t) {
      const clamp01 = (v) => Math.max(0, Math.min(1, v))
      const easeOut = (v) => 1 - Math.pow(1 - clamp01(v), 3)

      if (ent.kind === 'magicCircle') {
        const fade = t < 0.12 ? t / 0.12 : Math.pow(1 - t, 1.3)
        const r = ent.r0 + (ent.r1 - ent.r0) * easeOut(Math.min(1, t * 1.6))
        const rot = (ent.rot0 || 0) + ent.age * (ent.spin || 1.8)
        c.save()
        c.translate(ent.x, ent.y)
        if (ent.tiltAngle) c.rotate(ent.tiltAngle)
        c.scale(1, ent.squash ?? 0.35)
        c.globalAlpha = clamp01(fade * (ent.alpha ?? 0.96))

        drawGlow(c, 0, 0, r * 1.18, ent.color, 0.42)

        const lw = ent.lw || 3.2
        c.beginPath()
        c.arc(0, 0, r, 0, Math.PI * 2)
        strokeAdditive(c, ent.color, lw, 1, true)

        c.beginPath()
        c.arc(0, 0, r * 0.78, 0, Math.PI * 2)
        strokeAdditive(c, ent.sub, lw * 0.65, 0.9, false)

        c.save()
        c.rotate(rot)
        const spokes = ent.spokes || 8
        for (let i = 0; i < spokes; i++) {
          const a = (i * Math.PI * 2) / spokes
          const px = Math.cos(a) * r * 0.89
          const py = Math.sin(a) * r * 0.89
          c.fillStyle = i % 2 === 0 ? '#ffffff' : ent.sub
          c.beginPath()
          c.moveTo(px + Math.cos(a) * 8, py + Math.sin(a) * 8)
          c.lineTo(px - Math.sin(a) * 4.5, py + Math.cos(a) * 4.5)
          c.lineTo(px - Math.cos(a) * 8, py - Math.sin(a) * 8)
          c.lineTo(px + Math.sin(a) * 4.5, py - Math.cos(a) * 4.5)
          c.closePath()
          c.fill()
        }

        c.beginPath()
        if (ent.style === 'lotus') {
          for (let i = 0; i < 8; i++) {
            const ba = (i * Math.PI) / 4
            const cosB = Math.cos(ba)
            const sinB = Math.sin(ba)
            const rotPt = (lx, ly) => [lx * cosB - ly * sinB, lx * sinB + ly * cosB]
            const [sx, sy] = rotPt(0, r * 0.16)
            const [cx1, cy1] = rotPt(r * 0.25, r * 0.48)
            const [tx, ty] = rotPt(0, r * 0.77)
            const [cx2, cy2] = rotPt(-r * 0.25, r * 0.48)
            c.moveTo(sx, sy)
            c.quadraticCurveTo(cx1, cy1, tx, ty)
            c.quadraticCurveTo(cx2, cy2, sx, sy)
          }
        } else if (ent.style === 'hex') {
          for (let pass = 0; pass < 2; pass++) {
            const offA = pass * (Math.PI / 6) - rot * 1.5
            const rr = r * (pass === 0 ? 0.75 : 0.52)
            for (let k = 0; k < 6; k++) {
              const ha = offA + (k * Math.PI) / 3
              if (k === 0) c.moveTo(Math.cos(ha) * rr, Math.sin(ha) * rr)
              else c.lineTo(Math.cos(ha) * rr, Math.sin(ha) * rr)
            }
            c.closePath()
          }
        } else {
          for (let tri = 0; tri < 2; tri++) {
            const offA = tri * (Math.PI / 3) - rot * 1.5
            for (let k = 0; k < 3; k++) {
              const ta = offA + (k * Math.PI * 2) / 3 - Math.PI / 2
              const tx = Math.cos(ta) * r * 0.76
              const ty = Math.sin(ta) * r * 0.76
              if (k === 0) c.moveTo(tx, ty)
              else c.lineTo(tx, ty)
            }
            c.closePath()
          }
        }
        strokeAdditive(c, ent.sub, 2.1, 0.88, true)
        c.restore()
        c.restore()
        return
      }

      if (ent.kind === 'lightPillar') {
        const grow = 0.56 + 0.44 * (t < 0.18 ? easeOut(t / 0.18) : 1)
        const fade = t < 0.16 ? 0.45 + 0.55 * (t / 0.16) : Math.pow(1 - (t - 0.16) / 0.84, 1.38)
        const w = ent.width * (0.76 + 0.32 * grow) * (t > 0.6 ? 1 - (t - 0.6) * 0.82 : 1)
        if (w < 1.5) return
        const yTop = ent.dir === 'down' ? ent.yTop : ent.yBase - ent.height * grow
        const yBot = ent.yBase
        c.save()
        c.globalAlpha = clamp01(fade * (ent.alpha ?? 0.92))

        const hg = c.createLinearGradient(ent.x - w, 0, ent.x + w, 0)
        hg.addColorStop(0, ent.color + '00')
        hg.addColorStop(0.2, ent.color + '4a')
        hg.addColorStop(0.39, ent.sub + 'c4')
        hg.addColorStop(0.5, '#ffffff')
        hg.addColorStop(0.61, ent.sub + 'c4')
        hg.addColorStop(0.8, ent.color + '4a')
        hg.addColorStop(1, ent.color + '00')
        c.fillStyle = hg
        c.beginPath()
        c.moveTo(ent.x - w * 0.75, yTop)
        c.lineTo(ent.x + w * 0.75, yTop)
        c.lineTo(ent.x + w, yBot)
        c.lineTo(ent.x - w, yBot)
        c.closePath()
        c.fill()

        c.save()
        c.translate(ent.x, yBot)
        c.scale(1, 0.4)
        drawGlow(c, 0, 0, w * 1.55, ent.color, 0.85)
        c.restore()
        c.restore()
        return
      }

      if (ent.kind === 'slashArc') {
        // 三层加法辉光变宽月牙刀罡剑气（零 shadowBlur，宽幅霓虹晕 + 饱和刀身 + 炽白刀芯脊）
        const head = easeOut(Math.min(1, t * 2.05))
        const tail = Math.pow(clamp01((t - 0.22) / 0.78), 1.65)
        if (head - tail < 0.03) return
        const fade = t < 0.58 ? 1 : Math.max(0, 1 - (t - 0.58) / 0.42)
        const steps = 20
        const aSpan = ent.a1 - ent.a0
        const sq = ent.squash ?? 0.46

        const buildCrescent = (outMul, inMul, exp = 1) => {
          c.beginPath()
          for (let i = 0; i <= steps; i++) {
            const u = i / steps
            const prog = tail + (head - tail) * u
            const ang = ent.a0 + aSpan * prog
            const belly = Math.pow(Math.sin(Math.PI * u), exp)
            const rOut = ent.rx + ent.thick * outMul * belly
            const px = Math.cos(ang) * rOut
            const py = Math.sin(ang) * rOut * sq
            if (i === 0) c.moveTo(px, py)
            else c.lineTo(px, py)
          }
          for (let i = steps; i >= 0; i--) {
            const u = i / steps
            const prog = tail + (head - tail) * u
            const ang = ent.a0 + aSpan * prog
            const belly = Math.pow(Math.sin(Math.PI * u), exp)
            const rIn = Math.max(4, ent.rx - ent.thick * inMul * belly)
            c.lineTo(Math.cos(ang) * rIn, Math.sin(ang) * rIn * sq)
          }
          c.closePath()
        }

        c.save()
        c.translate(ent.x, ent.y)
        c.rotate(ent.tilt || 0)

        c.fillStyle = ent.color
        c.globalAlpha = clamp01(fade * 0.28)
        buildCrescent(1.55, 0.72, 0.9)
        c.fill()

        c.fillStyle = ent.color
        c.globalAlpha = clamp01(fade * 0.94)
        buildCrescent(1.0, 0.36, 1.0)
        c.fill()

        c.fillStyle = '#ffffff'
        c.globalAlpha = clamp01(fade)
        buildCrescent(0.4, 0.12, 1.25)
        c.fill()
        c.restore()
        return
      }

      if (ent.kind === 'curvedBolt') {
        const headU = easeOut(Math.min(1, t * 1.48))
        const tailU = clamp01(headU - (ent.trailSpan ?? 0.5) * (1 - t * 0.32))
        const fade = t > 0.74 ? Math.max(0, 1 - (t - 0.74) / 0.26) : 1
        if (headU <= tailU) return
        const ptAt = (u) => {
          const inv = 1 - u
          return [
            inv * inv * ent.x0 + 2 * inv * u * ent.cx + u * u * ent.x1,
            inv * inv * ent.y0 + 2 * inv * u * ent.cy + u * u * ent.y1,
          ]
        }
        const segs = 12
        c.save()
        c.lineCap = 'round'
        for (let i = 0; i < segs; i++) {
          const uA = tailU + ((headU - tailU) * i) / segs
          const uB = tailU + ((headU - tailU) * (i + 1)) / segs
          const frac = (i + 1) / segs
          const [ax, ay] = ptAt(uA)
          const [bx, by] = ptAt(uB)
          const w = Math.max(1.5, ent.width * frac)
          c.beginPath()
          c.moveTo(ax, ay)
          c.lineTo(bx, by)
          c.strokeStyle = ent.color
          c.globalAlpha = clamp01(fade * frac * 0.28)
          c.lineWidth = w * 2.6
          c.stroke()
          c.globalAlpha = clamp01(fade * frac * 0.92)
          c.lineWidth = w
          c.stroke()
          c.strokeStyle = '#ffffff'
          c.lineWidth = Math.max(0.8, w * 0.42)
          c.stroke()
        }
        const [hx, hy] = ptAt(headU)
        const s = ent.width * 2.5
        drawGlow(c, hx, hy, s * 1.65, ent.color, fade * 0.9)
        c.globalAlpha = clamp01(fade)
        c.fillStyle = '#ffffff'
        c.beginPath()
        c.moveTo(hx - s, hy)
        c.quadraticCurveTo(hx, hy - s * 0.22, hx, hy - s)
        c.quadraticCurveTo(hx, hy - s * 0.22, hx + s, hy)
        c.quadraticCurveTo(hx, hy + s * 0.22, hx, hy + s)
        c.quadraticCurveTo(hx, hy + s * 0.22, hx - s, hy)
        c.fill()
        c.restore()
        return
      }

      if (ent.kind === 'helixRibbon') {
        const fade = t < 0.12 ? t / 0.12 : Math.pow(1 - t, 1.2)
        const rise = 0.42 + 0.58 * easeOut(Math.min(1, t * 1.35))
        const yStart = ent.yBot - t * ent.height * 0.16
        const yEnd = ent.yBot - Math.min(1.06, rise * 1.12) * ent.height
        const steps = 24
        c.save()
        c.lineCap = 'round'
        c.lineJoin = 'round'
        for (let strand = 0; strand < 2; strand++) {
          const col = strand === 0 ? ent.color : ent.sub
          const ph0 = ent.phase + strand * Math.PI + ent.age * 7.6
          c.beginPath()
          for (let i = 0; i <= steps; i++) {
            const u = i / steps
            const yy = yStart + (yEnd - yStart) * u
            const aa = u * Math.PI * 3.2 + ph0
            const xx = ent.x + Math.sin(aa) * ent.radius * (1 - u * 0.22)
            if (i === 0) c.moveTo(xx, yy)
            else c.lineTo(xx, yy)
          }
          c.globalAlpha = clamp01(fade * 0.92)
          strokeAdditive(c, col, ent.lw || 5.2, 1, true)
        }
        c.restore()
        return
      }

      if (ent.kind === 'hexDome') {
        // 批量 3 次 stroke 完成整面水晶蜂巢护罩（比逐格模糊快 250 倍，软件渲染亦 60fps 丝滑）
        const fade = t < 0.12 ? t / 0.12 : Math.pow(1 - t, 1.28)
        const sweep = 0.28 + 0.88 * easeOut(Math.min(1, t * 1.55))
        c.save()
        c.translate(ent.x, ent.y)
        c.globalAlpha = clamp01(fade * 0.92)

        const dg = c.createRadialGradient(0, -ent.ry * 0.22, ent.rx * 0.16, 0, 0, Math.max(ent.rx, ent.ry))
        dg.addColorStop(0, '#ffffff10')
        dg.addColorStop(0.68, ent.color + '26')
        dg.addColorStop(1, ent.color + '8a')
        c.fillStyle = dg
        c.beginPath()
        c.roundRect(-ent.rx, -ent.ry, ent.rx * 2, ent.ry * 2, 16)
        c.fill()
        strokeAdditive(c, ent.sub, 2.4, 0.95, true)

        c.save()
        c.beginPath()
        c.roundRect(-ent.rx, -ent.ry, ent.rx * 2, ent.ry * 2, 16)
        c.clip()
        const hr = 21
        const dx = hr * 1.5
        const dy = hr * Math.sqrt(3)
        const buckets = [[], [], []]
        for (let gx = -ent.rx - hr, col = 0; gx <= ent.rx + hr; gx += dx, col++) {
          for (let gy = -ent.ry - hr; gy <= ent.ry + hr; gy += dy) {
            const py = gy + (col % 2 ? dy * 0.5 : 0)
            const normY = (ent.ry - py) / (ent.ry * 2)
            if (normY > sweep + 0.14) continue
            const distWave = Math.abs(normY - sweep)
            const bIdx = distWave < 0.09 ? 2 : distWave < 0.22 ? 1 : 0
            buckets[bIdx].push([gx, py])
          }
        }
        const addHexes = (pts) => {
          c.beginPath()
          const rCell = hr * 0.88
          for (let p = 0; p < pts.length; p++) {
            const [gx, py] = pts[p]
            for (let k = 0; k < 6; k++) {
              const ha = (k * Math.PI) / 3
              const vx = gx + Math.cos(ha) * rCell
              const vy = py + Math.sin(ha) * rCell
              if (k === 0) c.moveTo(vx, vy)
              else c.lineTo(vx, vy)
            }
            c.closePath()
          }
        }
        if (buckets[0].length) {
          addHexes(buckets[0])
          c.strokeStyle = ent.color
          c.lineWidth = 1.25
          c.globalAlpha = clamp01(fade * 0.3)
          c.stroke()
        }
        if (buckets[1].length) {
          addHexes(buckets[1])
          c.strokeStyle = ent.color
          c.lineWidth = 1.8
          c.globalAlpha = clamp01(fade * 0.72)
          c.stroke()
        }
        if (buckets[2].length) {
          addHexes(buckets[2])
          c.strokeStyle = '#ffffff'
          c.lineWidth = 2.2
          c.globalAlpha = clamp01(fade * 0.96)
          c.stroke()
        }
        c.restore()
        c.restore()
        return
      }

      if (ent.kind === 'aegisCrest') {
        // 圣盾战技专属：胸前绽放圣翼菱晶盾徽章
        const fade = t < 0.16 ? t / 0.16 : Math.pow(1 - t, 1.35)
        const sc = 0.72 + 0.34 * easeOut(Math.min(1, t * 1.8))
        const s = ent.size || 46
        c.save()
        c.translate(ent.x, ent.y - t * 14)
        c.scale(sc, sc)
        c.globalAlpha = clamp01(fade)
        drawGlow(c, 0, 0, s * 1.7, ent.color, 0.75)
        c.fillStyle = ent.color + '44'
        c.beginPath()
        c.moveTo(0, -s * 1.05)
        c.lineTo(s * 0.82, -s * 0.45)
        c.quadraticCurveTo(s * 0.72, s * 0.58, 0, s * 1.12)
        c.quadraticCurveTo(-s * 0.72, s * 0.58, -s * 0.82, -s * 0.45)
        c.closePath()
        c.fill()
        strokeAdditive(c, ent.sub, 3, 1, true)

        c.beginPath()
        c.moveTo(0, -s * 0.62)
        c.lineTo(0, s * 0.66)
        c.moveTo(-s * 0.46, -s * 0.14)
        c.lineTo(s * 0.46, -s * 0.14)
        strokeAdditive(c, '#ffffff', 2.4, 0.95, true)
        c.restore()
        return
      }

      if (ent.kind === 'elemSignature') {
        // 五属性专属技能/燃魂/奥义终结异象（火=龙炎双螺旋、水=潮汐漩涡圣莲、风=千樱真空刃球、光=圣裁天罚十字剑、月=绯月蚀心荆棘链）
        const fade = t < 0.14 ? t / 0.14 : Math.pow(1 - t, 1.32)
        const prog = easeOut(Math.min(1, t * 1.45))
        const r = ent.radius || 125
        c.save()
        c.globalAlpha = clamp01(fade)

        if (ent.elem === '火') {
          // 龙炎螺旋焚天阵：双股赤金火龙盘旋冲天
          const h = r * 2.35
          const yBot = ent.footY || ent.y + r * 0.75
          drawGlow(c, ent.x, ent.y, r * 1.25, ent.color, 0.55)
          for (let s = 0; s < 2; s++) {
            const col = s === 0 ? ent.color : ent.sub
            c.beginPath()
            const steps = 26
            for (let i = 0; i <= steps; i++) {
              const u = i / steps
              if (u > prog * 1.08) break
              const yy = yBot - u * h
              const ang = u * Math.PI * 3.8 + ent.age * 11 + s * Math.PI
              const rad = r * (0.78 - u * 0.32) * (0.65 + 0.35 * prog)
              const xx = ent.x + Math.cos(ang) * rad
              if (i === 0) c.moveTo(xx, yy)
              else c.lineTo(xx, yy)
            }
            strokeAdditive(c, col, ent.isUlt ? 10 : 7.5, 1, true)
          }
        } else if (ent.elem === '水') {
          // 沧澜漩涡潮汐莲：3D 旋转碧海漩涡环 + 盛放八瓣水晶莲华
          c.translate(ent.x, ent.y)
          drawGlow(c, 0, 0, r * 1.3, ent.color, 0.52)
          const bloomR = r * (0.48 + 0.58 * prog)
          c.save()
          c.rotate(ent.age * 1.8)
          c.fillStyle = ent.color + '2b'
          c.beginPath()
          for (let i = 0; i < 8; i++) {
            const a = (i * Math.PI) / 4
            const cosA = Math.cos(a)
            const sinA = Math.sin(a)
            const rp = (lx, ly) => [lx * cosA - ly * sinA, lx * sinA + ly * cosA]
            const [p0x, p0y] = rp(0, bloomR * 0.14)
            const [c1x, c1y] = rp(bloomR * 0.34, bloomR * 0.54)
            const [p1x, p1y] = rp(0, bloomR)
            const [c2x, c2y] = rp(-bloomR * 0.34, bloomR * 0.54)
            c.moveTo(p0x, p0y)
            c.quadraticCurveTo(c1x, c1y, p1x, p1y)
            c.quadraticCurveTo(c2x, c2y, p0x, p0y)
          }
          c.fill()
          strokeAdditive(c, ent.sub, 2.8, 0.95, true)
          c.restore()

          for (let ring = 0; ring < 2; ring++) {
            c.save()
            c.rotate(ring === 0 ? -0.22 : 0.24)
            c.scale(1, 0.38)
            c.beginPath()
            const a0 = ent.age * 7 + ring * Math.PI
            c.arc(0, ring * 45, bloomR * (1.05 + ring * 0.18), a0, a0 + Math.PI * 1.45)
            strokeAdditive(c, ent.color, 4.5, 0.9, true)
            c.restore()
          }
        } else if (ent.elem === '风') {
          // 千樱真空风刃球：多倾角高速球形真空剑气笼罩切割
          c.translate(ent.x, ent.y)
          drawGlow(c, 0, 0, r * 1.2, ent.color, 0.45)
          const tilts = [-0.95, -0.42, 0.15, 0.68, 1.22, -1.42, 0.92]
          const ringR = r * (0.68 + 0.42 * prog)
          for (let i = 0; i < tilts.length; i++) {
            c.save()
            c.rotate(tilts[i] + ent.age * (i % 2 === 0 ? 3.2 : -3.2))
            c.scale(1, 0.34)
            const startA = ent.age * 14 + i * 1.3
            c.beginPath()
            c.arc(0, 0, ringR, startA, startA + Math.PI * 1.28)
            strokeAdditive(c, i % 3 === 0 ? '#ff9ec8' : ent.color, ent.isUlt ? 4.4 : 3.4, 0.92, true)
            c.restore()
          }
        } else if (ent.elem === '光') {
          // 圣裁天罚十字剑阵：高空圣环开启，数柄巨型黄金圣裁光剑贯顶坠落！
          const swordCount = ent.isUlt ? 5 : 3
          const offsets = swordCount === 5 ? [-r * 0.78, -r * 0.38, 0, r * 0.38, r * 0.78] : [-r * 0.54, 0, r * 0.54]
          c.save()
          c.translate(ent.x, ent.y - r * 1.05)
          c.scale(1, 0.28)
          c.beginPath()
          c.arc(0, 0, r * (0.85 + 0.25 * prog), 0, Math.PI * 2)
          strokeAdditive(c, ent.color, 3.6, 0.9, true)
          c.restore()

          offsets.forEach((ox, idx) => {
            const localT = clamp01((t - idx * 0.055) * 2.4)
            if (localT <= 0) return
            const drop = easeOut(localT)
            const sx = ent.x + ox
            const tipY = ent.y - r * 1.15 + drop * (r * 1.65)
            const bladeLen = (ent.isUlt ? 150 : 122) * (idx === Math.floor(swordCount / 2) ? 1.18 : 0.92)
            const bw = ent.isUlt ? 13 : 10
            c.save()
            c.translate(sx, tipY)
            drawGlow(c, 0, -bladeLen * 0.3, bladeLen * 0.55, ent.color, 0.5)
            c.fillStyle = ent.color + 'cc'
            c.beginPath()
            c.moveTo(0, 0)
            c.lineTo(bw, -26)
            c.lineTo(bw * 0.72, -bladeLen)
            c.lineTo(-bw * 0.72, -bladeLen)
            c.lineTo(-bw, -26)
            c.closePath()
            c.fill()
            strokeAdditive(c, '#ffffff', 2.2, 0.95, true)
            // 十字护手
            c.beginPath()
            c.moveTo(-bw * 2.5, -bladeLen * 0.78)
            c.lineTo(bw * 2.5, -bladeLen * 0.78)
            strokeAdditive(c, ent.sub, 4.2, 1, true)
            c.restore()
          })
        } else {
          // 绯月蚀心荆棘链：背后的巨型绯紫新月 + 交错束缚的魅惑荆棘锁链
          c.save()
          c.translate(ent.x, ent.y - r * 0.08)
          const mr = r * (0.72 + 0.32 * prog)
          drawGlow(c, 0, 0, mr * 1.4, ent.color, 0.56)
          c.rotate(-0.35 + t * 0.25)
          c.fillStyle = ent.sub
          c.beginPath()
          c.arc(0, 0, mr, 0.35, Math.PI * 2 - 0.35)
          c.arc(mr * 0.34, -mr * 0.12, mr * 0.84, Math.PI * 2 - 0.45, 0.45, true)
          c.closePath()
          c.fill()
          strokeAdditive(c, '#ffffff', 2.2, 0.92, true)
          c.restore()

          const chainAngles = [-0.66, 0.66, 0.04]
          for (let k = 0; k < (ent.isUlt ? 3 : 2); k++) {
            c.save()
            c.translate(ent.x, ent.y)
            c.rotate(chainAngles[k])
            const span = r * 1.32 * prog
            c.beginPath()
            for (let i = -8; i <= 8; i++) {
              const px = (i / 8) * span
              const py = Math.sin(i * 1.2 + ent.age * 10) * 11
              if (i === -8) c.moveTo(px, py)
              else c.lineTo(px, py)
            }
            strokeAdditive(c, k % 2 === 0 ? '#ff4d9e' : ent.color, 3.6, 0.95, true)
            c.restore()
          }
        }
        c.restore()
        return
      }

      if (ent.kind === 'clawRend') {
        // 敌方【裂爪重击】：三道猩红黑曜魔爪撕裂斩痕
        const sweep = easeOut(Math.min(1, t * 2.3))
        const fade = t < 0.45 ? 1 : Math.max(0, 1 - (t - 0.45) / 0.55)
        const len = (ent.size || 135) * sweep
        c.save()
        c.translate(ent.x, ent.y)
        c.rotate(ent.tilt ?? -0.68)
        c.globalAlpha = clamp01(fade)
        ;[-28, 0, 28].forEach((offY, idx) => {
          const w = idx === 1 ? 11 : 8
          c.fillStyle = '#ff1e56'
          c.beginPath()
          c.moveTo(-len, offY - 4)
          c.quadraticCurveTo(0, offY - w - 6, len, offY + 4)
          c.quadraticCurveTo(0, offY + w - 6, -len, offY - 4)
          c.fill()
          c.fillStyle = '#fff0f5'
          c.beginPath()
          c.moveTo(-len * 0.86, offY - 3)
          c.quadraticCurveTo(0, offY - w * 0.42 - 6, len * 0.86, offY + 3)
          c.quadraticCurveTo(0, offY + w * 0.35 - 6, -len * 0.86, offY - 3)
          c.fill()
        })
        c.restore()
        return
      }

      if (ent.kind === 'mistWave') {
        // 敌方【绯雾冲击】：横扫我方阵线的粉紫催情魅雾潮汐
        const fade = t < 0.18 ? t / 0.18 : Math.pow(1 - t, 1.25)
        const drift = (t - 0.5) * 90
        c.save()
        c.globalAlpha = clamp01(fade * 0.82)
        for (let band = 0; band < 3; band++) {
          const yy = ent.y + (band - 1) * 46
          drawGlow(c, ent.x + drift * (band % 2 ? -1 : 1), yy, ent.width * 0.36, band === 1 ? '#ff4da6' : '#c668ff', 0.45)
          c.beginPath()
          const segs = 22
          for (let i = 0; i <= segs; i++) {
            const u = i / segs
            const px = ent.x - ent.width * 0.52 + u * ent.width * 1.04
            const py = yy + Math.sin(u * Math.PI * 3.5 + ent.age * 7 + band * 1.7) * 18
            if (i === 0) c.moveTo(px, py)
            else c.lineTo(px, py)
          }
          strokeAdditive(c, band % 2 === 0 ? '#ff5ca8' : '#d282ff', 6.5, 0.85, true)
        }
        c.restore()
        return
      }

      if (ent.kind === 'abyssLightning') {
        // 敌方【魔核狂暴】/ 二阶觉醒：暗红金边深渊狂雷劈落
        const fade = t < 0.12 ? 1 : Math.pow(1 - t, 1.55)
        c.save()
        c.globalAlpha = clamp01(fade)
        drawGlow(c, ent.x, ent.yBot, 95, '#ff1e56', 0.8)
        c.beginPath()
        const segs = 9
        for (let i = 0; i <= segs; i++) {
          const u = i / segs
          const yy = ent.yTop + (ent.yBot - ent.yTop) * u
          const jitter = i === 0 || i === segs ? 0 : Math.sin(i * 17.3 + (ent.seed || 0) + Math.floor(ent.age * 24)) * 28
          const xx = ent.x + jitter
          if (i === 0) c.moveTo(xx, yy)
          else c.lineTo(xx, yy)
        }
        strokeAdditive(c, '#ff245e', 6.5, 1, true)
        c.restore()
        return
      }

      if (ent.kind === 'starFlare') {
        const fade = t < 0.16 ? t / 0.16 : Math.pow(1 - t, 1.7)
        const r = ent.radius * (0.55 + 0.65 * easeOut(t))
        c.save()
        c.translate(ent.x, ent.y)
        c.rotate(ent.rot || 0)
        c.globalAlpha = clamp01(fade)
        drawGlow(c, 0, 0, r * 0.78, ent.color, 0.95)

        c.fillStyle = '#ffffff'
        const rays = ent.rays || 4
        for (let i = 0; i < rays; i++) {
          c.save()
          c.rotate((i * Math.PI) / (rays * 0.5))
          const len = i % 2 === 0 ? r : r * 0.58
          const w = i % 2 === 0 ? Math.max(3, r * 0.075) : Math.max(2, r * 0.045)
          c.beginPath()
          c.moveTo(-len, 0)
          c.quadraticCurveTo(0, -w, 0, -w)
          c.lineTo(len, 0)
          c.quadraticCurveTo(0, w, 0, w)
          c.closePath()
          c.fill()
          c.restore()
        }
        c.restore()
      }
    }

    function tickParticles(now) {
      particleRaf = 0
      const c = ensureFxCanvas()
      if (!c) return
      const dt = Math.min(0.045, Math.max(0.008, (now - lastParticleTs) / 1000))
      lastParticleTs = now
      const vw = window.innerWidth || 1280
      const vh = window.innerHeight || 800
      c.clearRect(0, 0, vw, vh)
      c.save()
      c.globalCompositeOperation = 'lighter'

      // 0. 电影级主体程序化几何层
      for (let i = cinematics.length - 1; i >= 0; i--) {
        const ent = cinematics[i]
        ent.age += dt
        if (ent.age < 0) continue
        if (ent.age >= ent.life) {
          cinematics.splice(i, 1)
          continue
        }
        drawCinematicEntity(c, ent, ent.age / ent.life)
      }

      // 1. 冲击波光环与地面圣泉涟漪（零 shadowBlur 双层加法光环）
      for (let i = shockwaves.length - 1; i >= 0; i--) {
        const sw = shockwaves[i]
        sw.age += dt
        if (sw.age < 0) continue
        if (sw.age >= sw.life) {
          shockwaves.splice(i, 1)
          continue
        }
        const t = sw.age / sw.life
        const ease = 1 - Math.pow(1 - t, 2.5)
        const r = Math.max(0.5, sw.r0 + (sw.r1 - sw.r0) * ease)
        const lw = Math.max(1.2, sw.lw * (1 - t * 0.65))
        c.save()
        c.globalAlpha = Math.max(0, (1 - t) * sw.alpha)
        c.beginPath()
        if (sw.flat) {
          c.ellipse(sw.x, sw.y, r, Math.max(0.5, r * 0.35), 0, 0, Math.PI * 2)
        } else {
          c.arc(sw.x, sw.y, r, 0, Math.PI * 2)
        }
        strokeAdditive(c, sw.color, lw, 1, lw >= 3)
        c.restore()
      }

      // 2. 定制矢量粒子层（预烘焙辉光贴图 + 零 shadowBlur 矢量花瓣/圣羽/晶星十字/宝石爱心/烈焰/水泡/破盾棱晶）
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]
        p.age += dt
        if (p.age < 0) continue
        if (p.age >= p.life) {
          particles.splice(i, 1)
          continue
        }
        const t = p.age / p.life
        if (p.shape === 'homing') {
          const dx = p.tx - p.x
          const dy = p.ty - p.y
          p.vx += dx * 15 * dt
          p.vy += dy * 15 * dt
          p.vx *= 0.91
          p.vy *= 0.91
          p.x += p.vx * dt
          p.y += p.vy * dt
        } else {
          const drag = Math.pow(p.drag ?? 0.94, dt * 60)
          p.vx *= drag
          p.vy = p.vy * drag + (p.gy ?? 0) * dt
          p.x += (p.vx + (p.sway ? Math.sin(p.age * 7.2 + (p.phase || 0)) * p.sway : 0)) * dt
          p.y += p.vy * dt
          if (p.vrot) p.rot = (p.rot || 0) + p.vrot * dt
        }

        const alpha = Math.max(0, Math.min(1, (t < 0.12 ? t / 0.12 : Math.pow(1 - t, p.fadeExp ?? 1.32)) * (p.alpha ?? 1)))
        if (alpha <= 0.01) continue
        c.save()
        c.globalAlpha = alpha

        if (p.shape === 'streak') {
          const tailX = p.x - p.vx * (p.tail ?? 0.048)
          const tailY = p.y - p.vy * (p.tail ?? 0.048)
          c.lineCap = 'round'
          c.strokeStyle = p.color
          c.globalAlpha = alpha * 0.35
          c.lineWidth = p.size * 2.4
          c.beginPath()
          c.moveTo(tailX, tailY)
          c.lineTo(p.x, p.y)
          c.stroke()

          c.globalAlpha = alpha
          c.lineWidth = p.size
          c.stroke()

          c.strokeStyle = '#ffffff'
          c.lineWidth = Math.max(1, p.size * 0.45)
          c.beginPath()
          c.moveTo((tailX + p.x) * 0.5, (tailY + p.y) * 0.5)
          c.lineTo(p.x, p.y)
          c.stroke()
        } else if (p.shape === 'shard') {
          drawGlow(c, p.x, p.y, p.size * 1.9, '#7df9ff', 0.52)
          c.translate(p.x, p.y)
          c.rotate(p.rot || 0)
          const s = p.size * (1 - t * 0.22)
          c.fillStyle = p.color
          c.beginPath()
          c.moveTo(0, -s * 1.55)
          c.lineTo(s * 0.88, -s * 0.15)
          c.lineTo(s * 0.35, s * 1.35)
          c.lineTo(-s * 0.78, s * 0.4)
          c.closePath()
          c.fill()
          c.strokeStyle = '#ffffff'
          c.lineWidth = 1.4
          c.stroke()
        } else if (p.shape === 'petal') {
          drawGlow(c, p.x, p.y, p.size * 1.6, p.color, 0.38)
          c.translate(p.x, p.y)
          c.rotate(p.rot || 0)
          c.scale(1, Math.max(0.24, Math.abs(Math.cos(p.age * 5.6 + (p.phase || 0)))))
          const s = p.size
          c.fillStyle = p.color
          c.beginPath()
          c.moveTo(0, -s)
          c.bezierCurveTo(s * 0.95, -s * 0.55, s * 0.85, s * 0.75, 0, s)
          c.bezierCurveTo(-s * 0.85, s * 0.75, -s * 0.95, -s * 0.55, 0, -s)
          c.fill()
          c.fillStyle = '#ffffff99'
          c.beginPath()
          c.ellipse(0, -s * 0.18, s * 0.28, s * 0.48, 0, 0, Math.PI * 2)
          c.fill()
        } else if (p.shape === 'feather') {
          drawGlow(c, p.x, p.y, p.size * 1.8, '#ffe38e', 0.44)
          c.translate(p.x, p.y)
          c.rotate(p.rot || 0)
          const s = p.size
          c.fillStyle = p.color
          c.beginPath()
          c.moveTo(0, -s * 1.4)
          c.quadraticCurveTo(s * 0.72, -s * 0.3, s * 0.18, s * 1.2)
          c.quadraticCurveTo(-s * 0.56, -s * 0.15, 0, -s * 1.4)
          c.fill()
          c.strokeStyle = '#ffffff'
          c.lineWidth = 1.15
          c.beginPath()
          c.moveTo(0, -s * 1.3)
          c.lineTo(s * 0.1, s * 1.35)
          c.stroke()
        } else if (p.shape === 'cross') {
          drawGlow(c, p.x, p.y, p.size * 2.1, p.color, 0.58)
          c.translate(p.x, p.y)
          const s = p.size * (1 - t * 0.22)
          c.fillStyle = p.color
          c.beginPath()
          c.moveTo(0, -s)
          c.lineTo(s * 0.28, -s * 0.28)
          c.lineTo(s, 0)
          c.lineTo(s * 0.28, s * 0.28)
          c.lineTo(0, s)
          c.lineTo(-s * 0.28, s * 0.28)
          c.lineTo(-s, 0)
          c.lineTo(-s * 0.28, -s * 0.28)
          c.closePath()
          c.fill()
          c.fillStyle = '#ffffff'
          c.beginPath()
          c.arc(0, 0, s * 0.3, 0, Math.PI * 2)
          c.fill()
        } else if (p.shape === 'heart') {
          drawGlow(c, p.x, p.y, p.size * 1.5, p.color, 0.45)
          c.translate(p.x, p.y)
          const s = p.size * 0.088 * (1 - t * 0.2)
          c.scale(s, s)
          c.fillStyle = p.color
          c.beginPath()
          c.moveTo(0, 7)
          c.bezierCurveTo(-10, -1, -12, -9, -6, -12)
          c.bezierCurveTo(-2, -14, 0, -10, 0, -7)
          c.bezierCurveTo(0, -10, 2, -14, 6, -12)
          c.bezierCurveTo(12, -9, 10, -1, 0, 7)
          c.fill()
        } else if (p.shape === 'bubble') {
          const r = Math.max(2, p.size * (1 - t * 0.18))
          drawGlow(c, p.x, p.y, r * 1.8, p.color, 0.34)
          c.strokeStyle = p.color
          c.lineWidth = 1.7
          c.beginPath()
          c.arc(p.x, p.y, r, 0, Math.PI * 2)
          c.stroke()
          c.fillStyle = '#ffffffdd'
          c.beginPath()
          c.arc(p.x - r * 0.32, p.y - r * 0.32, r * 0.28, 0, Math.PI * 2)
          c.fill()
        } else if (p.shape === 'flame') {
          drawGlow(c, p.x, p.y, p.size * 1.9, p.color, 0.5)
          c.translate(p.x, p.y)
          const s = p.size * (1 - t * 0.36)
          c.fillStyle = t < 0.35 ? '#fff3b8' : t < 0.72 ? p.color : '#d91656'
          c.beginPath()
          c.moveTo(0, -s * 1.65)
          c.quadraticCurveTo(s * 0.92, 0, 0, s)
          c.quadraticCurveTo(-s * 0.92, 0, 0, -s * 1.65)
          c.fill()
        } else {
          const r = Math.max(1.4, p.size * (p.shrink ? 1 - t * 0.45 : 1))
          drawGlow(c, p.x, p.y, r * 2.5, p.color, 0.85)
          c.fillStyle = '#ffffff'
          c.beginPath()
          c.arc(p.x, p.y, r * 0.48, 0, Math.PI * 2)
          c.fill()
        }
        c.restore()
      }

      c.restore()
      if (cinematics.length > 0 || particles.length > 0 || shockwaves.length > 0) {
        particleRaf = requestAnimationFrame(tickParticles)
      }
    }

    // 施法者起手元素法阵与跨屏二次贝塞尔流光弹道束
    function emitCastAndProjectiles(fromRect, toRect, opts = {}) {
      if (!ensureFxCanvas() || !fromRect?.width || !toRect?.width) return
      const { elem = '火', tier = 'basic', isReverse = false } = opts
      const pal = paletteOfElem(elem, opts.color)
      const x0 = isReverse ? toRect.left + toRect.width * 0.5 : fromRect.left + fromRect.width * 0.68
      const y0 = isReverse ? toRect.top + toRect.height * 0.46 : fromRect.top + fromRect.height * 0.45
      const x1 = isReverse ? fromRect.left + fromRect.width * 0.5 : toRect.left + toRect.width * 0.48
      const y1 = isReverse ? fromRect.top + fromRect.height * 0.5 : toRect.top + toRect.height * 0.46
      const dx = x1 - x0
      const dy = y1 - y0
      const len = Math.max(60, Math.hypot(dx, dy))
      const nx = -dy / len
      const ny = dx / len

      if (!isReverse) {
        const targetR = tier === 'ult' ? fromRect.width * 0.88 : tier === 'skill' || tier === 'overdrive' ? fromRect.width * 0.74 : fromRect.width * 0.58
        cinematics.push({
          kind: 'magicCircle',
          x: fromRect.left + fromRect.width * 0.5,
          y: fromRect.bottom - 18,
          r0: targetR * 0.52,
          r1: targetR,
          squash: 0.32,
          lw: tier === 'basic' ? 2.5 : 3.4,
          color: pal.main,
          sub: pal.sub,
          style: elem === '水' || elem === '风' ? 'lotus' : elem === '光' ? 'hex' : 'star',
          spin: 3.2,
          age: 0,
          life: tier === 'basic' ? 0.52 : 0.68,
        })
      }

      const boltCount = isReverse ? 3 : tier === 'ult' ? 5 : tier === 'overdrive' ? 4 : tier === 'skill' ? 3 : 2
      const spreadOffsets = boltCount >= 4 ? [-124, -48, 48, 124, 0] : boltCount === 3 ? [-90, 0, 90] : [-42, 46]
      for (let i = 0; i < boltCount; i++) {
        const arcOff = spreadOffsets[i % spreadOffsets.length] * (isReverse ? 1.18 : 1)
        cinematics.push({
          kind: 'curvedBolt',
          x0,
          y0,
          cx: (x0 + x1) * 0.5 + nx * arcOff,
          cy: (y0 + y1) * 0.5 + ny * arcOff - (isReverse ? 36 : 24),
          x1,
          y1,
          width: tier === 'ult' ? 11.5 : tier === 'skill' || tier === 'overdrive' ? 8.8 : 6.4,
          trailSpan: isReverse ? 0.6 : 0.52,
          color: isReverse ? '#ff3d88' : i % 2 === 0 ? pal.main : pal.sub,
          sub: pal.core,
          age: -i * 0.028,
          life: isReverse ? 0.52 : tier === 'basic' ? 0.36 : 0.44,
        })
      }
      kickParticleLoop()
    }

    // 在命中点上演分层级元素主特效（月牙刀罡多重连斩 + 五属性专属终结异象 + 天罚光柱 + 破盾棱晶）
    function emitImpactBurst(cx, cy, opts = {}) {
      if (!ensureFxCanvas()) return
      const {
        color = '#ff5d9e',
        elem = '火',
        tier = 'basic',
        count = 64,
        isCrit = false,
        isBreak = false,
        isUlt = false,
        isParry = false,
        footY = cy + 95,
      } = opts
      const pal = isParry ? { main: '#7df6ff', sub: '#ffe696', core: '#ffffff', deep: '#1678a8' } : paletteOfElem(elem, color)
      const palette = [pal.main, pal.sub, pal.core, '#ff82b8']
      const scale = isUlt ? 1.55 : tier === 'overdrive' ? 1.32 : tier === 'skill' || isParry ? 1.16 : 0.92

      // 1. 中心十字/八芒星镜头闪光
      cinematics.push({
        kind: 'starFlare',
        x: cx,
        y: cy,
        radius: (isUlt ? 185 : isCrit ? 136 : 96) * scale * 0.88,
        rays: isUlt || isBreak || isParry ? 8 : 4,
        rot: isParry ? Math.PI / 8 : 0,
        color: pal.main,
        sub: pal.sub,
        age: 0,
        life: isUlt ? 0.58 : 0.42,
      })

      // 2. 变宽月牙刀罡连斩弧
      const slashConfigs = isUlt
        ? [
            { tilt: -0.62, rx: 172, thick: 36, delay: 0 },
            { tilt: 0.68, rx: 178, thick: 36, delay: 0.055 },
            { tilt: 0.04, rx: 202, thick: 40, delay: 0.11 },
            { tilt: 1.48, rx: 164, thick: 32, delay: 0.16 },
          ]
        : tier === 'overdrive'
          ? [
              { tilt: -0.58, rx: 152, thick: 31, delay: 0 },
              { tilt: 0.64, rx: 156, thick: 31, delay: 0.06 },
              { tilt: -0.05, rx: 170, thick: 34, delay: 0.12 },
            ]
          : tier === 'skill' || isParry
            ? [
                { tilt: -0.55, rx: 134, thick: 27, delay: 0 },
                { tilt: 0.62, rx: 136, thick: 27, delay: 0.065 },
                { tilt: 0.08, rx: 146, thick: 24, delay: 0.125 },
              ]
            : [
                { tilt: -0.52, rx: 116, thick: 23, delay: 0 },
                { tilt: 0.48, rx: 102, thick: 17, delay: 0.06 },
              ]

      slashConfigs.forEach((sc, idx) => {
        cinematics.push({
          kind: 'slashArc',
          x: cx,
          y: cy,
          rx: sc.rx,
          thick: sc.thick,
          squash: 0.46,
          tilt: sc.tilt,
          a0: idx % 2 === 0 ? -Math.PI * 0.84 : Math.PI * 0.84,
          a1: idx % 2 === 0 ? Math.PI * 0.62 : -Math.PI * 0.62,
          color: idx % 2 === 0 ? pal.main : pal.sub,
          age: -sc.delay,
          life: isUlt ? 0.66 : tier === 'basic' ? 0.46 : 0.56,
        })
      })

      // 3. 战技 / 燃魂 / 奥义专属：脚下 3D 元素法阵 + 五属性标志性终结异象 + 通天体积光柱
      if (tier === 'skill' || tier === 'overdrive' || isUlt) {
        const sigR = isUlt ? 172 : 128
        cinematics.push({
          kind: 'magicCircle',
          x: cx,
          y: footY,
          r0: sigR * 0.5,
          r1: sigR,
          squash: 0.34,
          lw: isUlt ? 4.2 : 3.2,
          color: pal.main,
          sub: pal.sub,
          style: elem === '水' || elem === '风' ? 'lotus' : elem === '光' ? 'hex' : 'star',
          spin: elem === '风' ? 4.8 : 2.5,
          age: 0,
          life: isUlt ? 0.88 : 0.68,
        })

        cinematics.push({
          kind: 'elemSignature',
          elem,
          x: cx,
          y: cy,
          footY,
          radius: isUlt ? 156 : tier === 'overdrive' ? 132 : 114,
          isUlt: !!(isUlt || tier === 'overdrive'),
          color: pal.main,
          sub: pal.sub,
          age: -0.02,
          life: isUlt ? 0.86 : 0.68,
        })

        if (isUlt || tier === 'overdrive' || elem === '光' || elem === '火' || elem === '月') {
          cinematics.push({
            kind: 'lightPillar',
            x: cx,
            yTop: elem === '光' || isUlt ? 0 : cy - 240,
            yBase: footY,
            height: isUlt ? 560 : 360,
            width: isUlt ? 98 : tier === 'overdrive' ? 72 : 56,
            dir: elem === '光' ? 'down' : 'up',
            color: pal.main,
            sub: pal.sub,
            alpha: isUlt ? 0.88 : 0.72,
            age: -0.02,
            life: isUlt ? 0.78 : 0.58,
          })
        }
      }

      // 4. 双重扩散能量冲击波
      shockwaves.push({
        x: cx,
        y: cy,
        r0: 16,
        r1: isUlt ? 225 : isBreak || isParry ? 175 : isCrit ? 142 : 104,
        lw: isUlt || isBreak ? 7.5 : 4.6,
        color: isBreak || isParry ? '#7df6ff' : pal.main,
        alpha: 0.94,
        age: 0,
        life: isUlt ? 0.56 : 0.42,
      })
      if (isCrit || isBreak || isUlt || isParry || tier !== 'basic') {
        shockwaves.push({
          x: cx,
          y: cy,
          r0: 10,
          r1: isUlt ? 168 : 118,
          lw: 3.8,
          color: pal.sub,
          alpha: 0.88,
          age: -0.05,
          life: 0.46,
        })
      }

      // 5. 元素特征形态粒子喷发
      const n = isUlt ? Math.min(108, Math.max(count, 96)) : isCrit ? Math.min(82, Math.max(count, 68)) : Math.min(count, 48)
      for (let i = 0; i < n; i++) {
        const ang = Math.random() * Math.PI * 2
        const spd = (isUlt ? 220 : 140) + Math.random() * (isUlt ? 510 : isCrit ? 390 : 275)
        let shape = i % 3 !== 0 ? 'streak' : 'orb'
        if (i % 3 === 0) {
          if (elem === '火' || tier === 'overdrive') shape = 'flame'
          else if (elem === '风') shape = 'petal'
          else if (elem === '水') shape = 'bubble'
          else if (elem === '光') shape = 'feather'
          else if (elem === '月') shape = 'heart'
        }
        const isThemed = shape !== 'streak' && shape !== 'orb'
        pushParticle({
          shape,
          x: cx + (Math.random() - 0.5) * (isThemed ? 54 : 24),
          y: cy + (Math.random() - 0.5) * (isThemed ? 54 : 24),
          vx: Math.cos(ang) * (isThemed ? spd * 0.55 : spd),
          vy: shape === 'flame' ? -(145 + Math.random() * 240) : Math.sin(ang) * (isThemed ? spd * 0.55 : spd) - 45,
          gy: shape === 'flame' ? -90 : shape === 'feather' || shape === 'petal' ? 90 : shape === 'bubble' ? -60 : 360,
          drag: isThemed ? 0.96 : 0.915,
          sway: shape === 'petal' || shape === 'feather' ? 56 : 0,
          phase: Math.random() * Math.PI * 2,
          rot: Math.random() * Math.PI * 2,
          vrot: (Math.random() - 0.5) * 9,
          size:
            shape === 'flame'
              ? 9 + Math.random() * 8
              : shape === 'petal' || shape === 'feather'
                ? 8.5 + Math.random() * 6.5
                : shape === 'heart'
                  ? 11.5 + Math.random() * 6
                  : shape === 'bubble'
                    ? 5 + Math.random() * 6.5
                    : shape === 'streak'
                      ? 2.5 + Math.random() * 2.8
                      : 3.4 + Math.random() * 4.4,
          tail: isUlt ? 0.056 : 0.045,
          shrink: true,
          color: shape === 'petal' ? (i % 2 ? '#ff9ec8' : '#8ef5c8') : palette[i % palette.length],
          age: 0,
          life: (isThemed ? 0.58 : 0.36) + Math.random() * (isUlt ? 0.44 : 0.28),
        })
      }

      // 6. 弱点破盾 BREAK / 完美弹反：大型多面体棱晶玻璃护盾爆碎飞溅
      if (isBreak || isParry) {
        cinematics.push({
          kind: 'magicCircle',
          x: cx,
          y: cy,
          r0: 68,
          r1: 170,
          squash: 0.92,
          lw: 4.5,
          color: '#7df9ff',
          sub: '#ffe699',
          style: 'hex',
          spin: 5.2,
          age: 0,
          life: 0.52,
        })
        for (let s = 0; s < 38; s++) {
          const ang = (s / 38) * Math.PI * 2 + (Math.random() - 0.5) * 0.2
          const spd = 210 + Math.random() * 470
          pushParticle({
            shape: 'shard',
            x: cx + Math.cos(ang) * 24,
            y: cy + Math.sin(ang) * 24,
            vx: Math.cos(ang) * spd,
            vy: Math.sin(ang) * spd - 110,
            gy: 650,
            drag: 0.95,
            size: 7 + Math.random() * 8,
            rot: Math.random() * Math.PI,
            vrot: (Math.random() - 0.5) * 20,
            color: s % 3 === 0 ? '#ffffff' : s % 2 === 0 ? '#7df6ff' : '#ffe6a3',
            age: 0,
            life: 0.54 + Math.random() * 0.34,
          })
        }
      }
      kickParticleLoop()
    }

    // 圣泉治愈 / 水晶圣盾 / 团长宠幸专属电影级神圣演出
    function emitSupportAuraOnAllies(mode = 'heal', targetOnlyIdx = null, elem = '水') {
      if (!ensureFxCanvas()) return
      const squadBox = root.querySelector('.cr-squad-formation')
      const cards = root.querySelectorAll('.cr-ally-unit:not(.is-ko)')
      if (!cards.length) return

      const mainCol = mode === 'shield' ? '#66f0ff' : mode === 'caress' ? '#ff5d9e' : elem === '光' ? '#ffe074' : elem === '月' ? '#e88cff' : '#4effb8'
      const subCol = mode === 'shield' ? '#ffe599' : mode === 'caress' ? '#ffe29a' : elem === '光' ? '#ffffff' : '#ffe89e'

      // 全队脚下横跨三人阵线的巨型 3D 圣殿大魔法阵（起始半径即饱满展开）
      if (squadBox && !(Number.isInteger(targetOnlyIdx) && targetOnlyIdx >= 0)) {
        const sr = squadBox.getBoundingClientRect()
        if (sr.width) {
          cinematics.push({
            kind: 'magicCircle',
            x: sr.left + sr.width * 0.5,
            y: sr.bottom - 14,
            r0: sr.width * 0.34,
            r1: sr.width * 0.56,
            squash: 0.24,
            lw: 3.8,
            color: mainCol,
            sub: subCol,
            style: mode === 'shield' ? 'hex' : 'lotus',
            spokes: 12,
            spin: 1.5,
            age: 0,
            life: 1.08,
          })
        }
      }

      cards.forEach((card, idx) => {
        if (Number.isInteger(targetOnlyIdx) && targetOnlyIdx >= 0 && idx !== targetOnlyIdx) return
        const r = card.getBoundingClientRect()
        if (!r.width) return
        const cx = r.left + r.width * 0.5
        const cy = r.top + r.height * 0.5
        const footY = r.bottom - 16
        const stagger = Number.isInteger(targetOnlyIdx) && targetOnlyIdx >= 0 ? 0 : idx * 0.032
        const surgeCls = mode === 'shield' ? 'is-shield-surge' : mode === 'caress' ? 'is-caress-surge' : 'is-heal-surge'
        card.classList.remove('is-heal-surge', 'is-shield-surge', 'is-caress-surge')
        void card.offsetWidth
        card.classList.add(surgeCls)
        scheduleFx(() => card.classList.remove(surgeCls), 960)

        if (mode === 'heal') {
          const hbar = card.querySelector('.cr-hbar')
          if (hbar) {
            hbar.classList.remove('is-hp-healed')
            void hbar.offsetWidth
            hbar.classList.add('is-hp-healed')
            scheduleFx(() => hbar.classList.remove('is-hp-healed'), 920)
          }
        }

        // 1. 每位女伴脚下独立旋转 3D 圣莲 / 棱晶法阵
        cinematics.push({
          kind: 'magicCircle',
          x: cx,
          y: footY,
          r0: r.width * 0.36,
          r1: r.width * 0.68,
          squash: 0.33,
          lw: 3.2,
          color: mainCol,
          sub: subCol,
          style: mode === 'shield' ? 'hex' : 'lotus',
          spin: mode === 'shield' ? -2.2 : 2.5,
          age: -stagger,
          life: 0.98,
        })

        if (mode === 'shield') {
          // 2A. 守护战技：60fps 批量六边形水晶蜂巢护罩 + 胸前圣翼菱晶盾徽章！
          cinematics.push({
            kind: 'hexDome',
            x: cx,
            y: cy,
            rx: r.width * 0.49,
            ry: r.height * 0.49,
            color: mainCol,
            sub: subCol,
            age: -stagger,
            life: 0.96,
          })
          cinematics.push({
            kind: 'aegisCrest',
            x: cx,
            y: r.top + r.height * 0.42,
            size: Math.min(54, r.width * 0.24),
            color: mainCol,
            sub: subCol,
            age: -stagger - 0.04,
            life: 0.88,
          })
        } else {
          // 2B. 治愈 / 宠幸：即时高挑极光圣泉光幕 + 双螺旋环绕上升丝带 + 胸口圣愈星芒！
          cinematics.push({
            kind: 'lightPillar',
            x: cx,
            yTop: r.top - 40,
            yBase: footY + 6,
            height: r.height * 1.1,
            width: r.width * 0.52,
            dir: 'up',
            color: mainCol,
            sub: subCol,
            alpha: mode === 'caress' ? 0.7 : 0.78,
            age: -stagger,
            life: 0.96,
          })
          cinematics.push({
            kind: 'helixRibbon',
            x: cx,
            yBot: footY,
            height: r.height * 0.98,
            radius: r.width * 0.43,
            lw: 5.6,
            phase: idx * 1.15,
            color: mainCol,
            sub: mode === 'caress' ? '#ffe094' : '#ff9ec8',
            age: -stagger,
            life: 0.98,
          })
          cinematics.push({
            kind: 'starFlare',
            x: cx,
            y: r.top + r.height * 0.44,
            radius: r.width * 0.46,
            rays: mode === 'caress' ? 4 : 8,
            color: mainCol,
            sub: subCol,
            age: -stagger - 0.03,
            life: 0.54,
          })
        }

        // 双层地面涟漪扩散环
        for (let rw = 0; rw < 2; rw++) {
          shockwaves.push({
            x: cx,
            y: footY,
            r0: 18,
            r1: r.width * (0.74 + rw * 0.16),
            lw: 4 - rw * 1.2,
            flat: true,
            color: rw === 0 ? mainCol : subCol,
            alpha: 0.9,
            age: -stagger - rw * 0.1,
            life: 0.72,
          })
        }

        // 3. 分布全卡高度的升腾矢量晶星十字、天使圣羽、樱瓣、珍珠水泡与红宝石爱心
        const pCount = mode === 'caress' ? 32 : 36
        for (let i = 0; i < pCount; i++) {
          const px = r.left + 12 + Math.random() * Math.max(20, r.width - 24)
          const py = r.bottom - 16 - Math.random() * (r.height * 0.82)
          let shape = 'orb'
          if (mode === 'shield') {
            shape = i % 3 === 0 ? 'cross' : i % 5 === 0 ? 'feather' : 'orb'
          } else if (mode === 'caress') {
            shape = i % 3 === 0 ? 'heart' : i % 2 === 0 ? 'petal' : 'orb'
          } else {
            if (i % 3 === 0) shape = 'cross'
            else if (i % 4 === 0) shape = elem === '光' ? 'feather' : elem === '月' ? 'petal' : 'bubble'
            else if (i % 5 === 0) shape = 'feather'
            else if (i % 7 === 0) shape = 'heart'
          }
          pushParticle({
            shape,
            x: px,
            y: py,
            vx: (Math.random() - 0.5) * 36,
            vy: -(92 + Math.random() * 155),
            gy: -24,
            drag: 0.985,
            sway: 36 + Math.random() * 28,
            phase: Math.random() * Math.PI * 2,
            rot: Math.random() * Math.PI * 2,
            vrot: (Math.random() - 0.5) * 5,
            size:
              shape === 'cross'
                ? 9.5 + Math.random() * 6
                : shape === 'feather' || shape === 'petal'
                  ? 9.5 + Math.random() * 6.5
                  : shape === 'heart'
                    ? 11 + Math.random() * 5.5
                    : shape === 'bubble'
                      ? 5 + Math.random() * 6
                      : 3.4 + Math.random() * 4.4,
            shrink: true,
            color: i % 3 === 0 ? subCol : i % 4 === 1 ? '#ff9ec8' : mainCol,
            age: -stagger - Math.random() * 0.08,
            life: 0.82 + Math.random() * 0.46,
          })
        }
      })
      kickParticleLoop()
    }

    // 绯欲魂珠飞入当前行动女伴体内的追踪流光束
    function emitOrbHomingStream(fromX, fromY, allyIdx, kind = 'lust') {
      if (!ensureFxCanvas()) return
      const cards = root.querySelectorAll('.cr-ally-unit')
      const targetCard = cards[allyIdx] || cards[0]
      if (!targetCard) return
      const tr = targetCard.getBoundingClientRect()
      const tx = tr.left + tr.width * 0.5
      const ty = tr.top + tr.height * 0.48
      const c1 = kind === 'sp' ? '#7df6ff' : '#ff66aa'
      const c2 = '#ffe696'
      for (let i = 0; i < 26; i++) {
        const ang = Math.random() * Math.PI * 2
        const burst = 80 + Math.random() * 150
        particles.push({
          shape: 'homing',
          x: fromX + (Math.random() - 0.5) * 14,
          y: fromY + (Math.random() - 0.5) * 14,
          tx,
          ty,
          vx: Math.cos(ang) * burst,
          vy: Math.sin(ang) * burst - 60,
          size: 3.5 + Math.random() * 3.8,
          shrink: true,
          color: i % 2 === 0 ? c1 : c2,
          age: 0,
          life: 0.44 + Math.random() * 0.16,
        })
      }
      kickParticleLoop()
    }

    function captureHpSnapshot() {
      if (!battle) return
      prevEnemyHpPct = {}
      battle.enemies.forEach((e, idx) => {
        prevEnemyHpPct[idx] = Math.max(0, Math.min(100, Math.round((e.hp / e.maxHp) * 100)))
      })
      prevAllyHpPct = {}
      battle.allies.forEach((a) => {
        // A living ally below 0.5% still needs the one-shot defeat animation on the next hit.
        prevAllyHpPct[a.id] = Math.max(a.alive ? 1 : 0, Math.min(100, Math.round((a.hp / a.maxHp) * 100)))
      })
    }

    function animateHpTrails() {
      if (!battle) return
      battle.enemies.forEach((e, idx) => {
        prevEnemyHpPct[idx] = Math.max(0, Math.min(100, Math.round((e.hp / e.maxHp) * 100)))
      })
      battle.allies.forEach((a) => {
        prevAllyHpPct[a.id] = Math.max(0, Math.min(100, Math.round((a.hp / a.maxHp) * 100)))
      })
      const trails = root.querySelectorAll('.cr-hp-trail[data-to]')
      if (!trails.length) return
      scheduleFx(() => {
        trails.forEach((node) => {
          void node.offsetWidth
          node.style.width = `${node.dataset.to}%`
        })
      }, 65)
    }

    function pauseModalVideos() {
      root.querySelectorAll('video').forEach((v) => {
        try {
          v.pause()
          v.removeAttribute('src')
          v.load?.()
        } catch {}
      })
    }

    const root = document.createElement('section')
    root.className = 'cr-root'
    el.replaceChildren(root)

    const artOf = (id, stripped = false) => {
      const h = heroById(id)
      if (stripped && h?.stripArt) return asset(h.stripArt)
      return asset('asset' + id + '.webp')
    }
    const wearsStripInField = (id) => {
      const h = heroById(id)
      return !!(h?.stripArt && (cs.wearStrip.includes(id) || cs.outfits.includes(h.stripArt)))
    }
    const frameOf = (rank) => asset('edge-' + (rank || 'sr').toLowerCase() + '.webp')

    function persistBoth() {
      if (profile) saveState(cs)
      else { saveState(cs); save?.() }
    }

    function squadPower() {
      return cs.squad.reduce((sum, id) => {
        const h = heroById(id)
        const rel = heroRelic(st, cs, id)
        return sum + (h ? levelStats(h, heroLevel(st, cs, id), rel).power : 0)
      }, 0)
    }

    function launchStageWithStoryCheck(stageId, forceStory = false) {
      const stage = stageById(stageId)
      const firstUnwon = !cs.cleared.includes(stage.id)
      if (stage.prelude && (forceStory || firstUnwon)) {
        activePreludeStage = stage
        sfx?.('magic')
        render()
        return
      }
      startStage(stageId, false, null)
    }

    function startStage(stageId, prechargeLust = false, preludeBuff = null) {
      clearTimeout(autoTimer)
      clearTimeout(cutinTimer)
      clearTimeout(introTimer)
      clearTimeout(parryTimer)
      clearTimeout(orbTimer)
      clearFxTimers()
      clearParticles()
      parryState = null
      activeOrb = null
      prevEnemyHpPct = {}
      prevAllyHpPct = {}
      activePreludeStage = null
      activeSurrender = null
      activeTryst = null
      kneadTravel = 0
      lastKneadPt = null
      kneadHolding = false
      const stage = Number(stageId) === 99 ? ABYSS_TRIAL_STAGE : stageById(stageId)
      normalizeSquad(st, cs)
      battle = createBattle({
        squadIds: cs.squad,
        stage,
        levelFn: (id) => heroLevel(st, cs, id),
        relicFn: (id) => heroRelic(st, cs, id),
        prechargeLust,
        preludeBuff,
        hardMode: !!cs.hardMode,
        abyssClears: cs.abyssClears || 0,
        abyssAffixKey: cs.abyssAffix || 'standard',
      })
      activeCutin = null
      victoryReport = null
      tab = 'battle'
      const introDur = speedMul === 3 ? 620 : speedMul === 2 ? 820 : 1280
      battleIntro = {
        isBoss: !!stage.isBoss,
        isAbyss: !!stage.isAbyssTrial,
        code: stage.code,
        name: stage.name,
        chapterName: stage.chapterName,
        weak: stage.weak || [],
      }
      sfx?.('weapon1')
      playHeartbeat(st, !!stage.isBoss)
      render()
      introTimer = setTimeout(() => {
        battleIntro = null
        const introEl = root.querySelector('.cr-battle-intro')
        if (introEl) introEl.remove()
        if (battle?.stage?.id === 1 && battle?.allies?.[0]?.hero && !autoMode) {
          playHeroMoveEroticSfx(st, asset, battle.allies[0].hero, 'basic')
        }
        scheduleAutoIfNeeded()
      }, introDur)
    }

    // 在战场层生成电影级二次贝塞尔弧形元素弹道（取代旧版直线 CSS 条）
    function spawnStrikeBeam(screenEl, fromRect, toRect, color = '#ff5d9e', isCrit = false, elem = '火', tier = 'basic') {
      if (!screenEl || !fromRect || !toRect || !fromRect.width || !toRect.width) return
      emitCastAndProjectiles(fromRect, toRect, { color, elem, tier: isCrit && tier === 'basic' ? 'skill' : tier })
    }

    function flashEnemyImpact(node, heavyHitstop = false) {
      if (!node) return
      node.classList.remove('is-hit-flash', 'is-hitstop')
      void node.offsetWidth
      if (heavyHitstop) {
        node.classList.add('is-hitstop')
        scheduleFx(() => {
          node.classList.remove('is-hitstop')
          node.classList.add('is-hit-flash')
        }, 64)
        scheduleFx(() => node.classList.remove('is-hit-flash'), 430)
      } else {
        node.classList.add('is-hit-flash')
        scheduleFx(() => node.classList.remove('is-hit-flash'), 380)
      }
    }

    function spawnCascadingSubHits(enemyNode, totalDmg, hits, elemColor) {
      if (!enemyNode || !totalDmg || hits <= 1) return
      const stageBox = enemyNode.querySelector('.cr-foe-stage') || enemyNode
      const weights = hits === 5 ? [0.14, 0.16, 0.18, 0.21, 0.31] : hits === 4 ? [0.18, 0.22, 0.25, 0.35] : [0.25, 0.31, 0.44]
      let acc = 0
      const offsets = [
        [34, 38],
        [66, 30],
        [44, 22],
        [62, 44],
        [50, 18],
      ]
      weights.forEach((w, idx) => {
        const isLast = idx === weights.length - 1
        const part = isLast ? Math.max(1, totalDmg - acc) : Math.max(1, Math.round(totalDmg * w))
        acc += part
        scheduleFx(() => {
          if (!stageBox.isConnected) return
          const tag = document.createElement('b')
          tag.className = 'cr-subhit-num' + (isLast ? ' is-finisher' : '')
          const [lx, ty] = offsets[idx % offsets.length]
          tag.style.left = `${lx}%`
          tag.style.top = `${ty}%`
          tag.textContent = `${isLast ? `${hits} HIT! ` : ''}-${part}`
          stageBox.appendChild(tag)
          const r = stageBox.getBoundingClientRect()
          if (r.width) {
            emitImpactBurst(r.left + (r.width * lx) / 100, r.top + (r.height * ty) / 100, {
              color: elemColor,
              count: isLast ? 56 : 24,
              isCrit: isLast,
            })
          }
          scheduleFx(() => tag.remove(), 520)
        }, 45 + idx * 68)
      })
    }

    function triggerEnemyAttackVisuals() {
      const curScreen = root.querySelector('.cr-battle-screen')
      if (!curScreen) return
      const foeNode = curScreen.querySelector('.cr-enemy-card.is-foe-attacking') || curScreen.querySelector('.cr-enemy-card:not(.is-dead)')
      const hurtNodes = curScreen.querySelectorAll('.cr-ally-unit.is-jiggling')
      const targets = hurtNodes.length ? [...hurtNodes] : [curScreen.querySelector('.cr-ally-unit:not(.is-ko)')].filter(Boolean)
      const intentKey = battle?.lastEnemyIntentKey || (targets.length > 1 ? 'aoe' : 'strike')
      const squadBox = curScreen.querySelector('.cr-squad-formation')

      if (ensureFxCanvas() && intentKey === 'aoe' && squadBox) {
        const sr = squadBox.getBoundingClientRect()
        if (sr.width) {
          cinematics.push({
            kind: 'mistWave',
            x: sr.left + sr.width * 0.5,
            y: sr.top + sr.height * 0.5,
            width: sr.width * 1.06,
            age: 0,
            life: 0.85,
          })
          kickParticleLoop()
        }
      }

      if (foeNode && targets.length) {
        const fr = foeNode.getBoundingClientRect()
        targets.forEach((allyEl, idx) => {
          const ar = allyEl.getBoundingClientRect()
          scheduleFx(() => {
            const acx = ar.left + ar.width * 0.5
            const acy = ar.top + ar.height * 0.48
            if (intentKey === 'seduce') {
              // 魅惑榨取：紫粉荆棘锁链引爆 + 反向摄魂丝带吸回首领体内！
              cinematics.push({
                kind: 'elemSignature',
                elem: '月',
                x: acx,
                y: acy,
                footY: ar.bottom - 16,
                radius: 108,
                isUlt: false,
                color: '#ff3d9a',
                sub: '#d678ff',
                age: 0,
                life: 0.72,
              })
              emitCastAndProjectiles(fr, ar, { color: '#ff2e88', elem: '月', tier: 'skill', isReverse: true })
              kickParticleLoop()
            } else if (intentKey === 'heavy') {
              // 魔核狂暴：高空深渊血雷贯顶轰击！
              cinematics.push({
                kind: 'abyssLightning',
                x: acx,
                yTop: Math.max(0, ar.top - 160),
                yBot: acy + 30,
                seed: idx * 3.7,
                age: 0,
                life: 0.52,
              })
              emitImpactBurst(acx, acy, {
                color: '#ff1e56',
                elem: '火',
                tier: 'skill',
                count: 58,
                isCrit: true,
                footY: ar.bottom - 18,
              })
            } else if (intentKey === 'aoe') {
              emitCastAndProjectiles(fr, ar, { color: '#ff5ca8', elem: '月', tier: 'skill' })
              scheduleFx(() => {
                for (let p = 0; p < 18; p++) {
                  pushParticle({
                    shape: p % 2 === 0 ? 'heart' : 'petal',
                    x: acx + (Math.random() - 0.5) * ar.width * 0.75,
                    y: acy + (Math.random() - 0.5) * ar.height * 0.55,
                    vx: (Math.random() - 0.5) * 90,
                    vy: -(60 + Math.random() * 120),
                    gy: -18,
                    drag: 0.97,
                    sway: 38,
                    phase: Math.random() * 6.28,
                    size: 10 + Math.random() * 6,
                    shrink: true,
                    color: p % 2 === 0 ? '#ff5ca8' : '#d884ff',
                    age: 0,
                    life: 0.7 + Math.random() * 0.3,
                  })
                }
                kickParticleLoop()
              }, 85)
            } else {
              // 裂爪重击：三道猩红黑曜魔爪撕裂
              emitCastAndProjectiles(fr, ar, { color: '#ff2e6e', elem: '火', tier: 'basic' })
              scheduleFx(() => {
                cinematics.push({
                  kind: 'clawRend',
                  x: acx,
                  y: acy,
                  size: Math.min(148, ar.width * 0.64),
                  tilt: idx % 2 === 0 ? -0.68 : 0.64,
                  age: 0,
                  life: 0.48,
                })
                emitImpactBurst(acx, acy, {
                  color: '#ff2e6e',
                  elem: '火',
                  tier: 'basic',
                  count: 42,
                  isCrit: true,
                  footY: ar.bottom - 18,
                })
              }, 80)
            }
          }, idx * 50)
        })
      }
      const vig = document.createElement('div')
      vig.className = 'cr-hurt-vignette'
      curScreen.appendChild(vig)
      scheduleFx(() => vig.remove(), 460)
    }

    function triggerBattleVisualFx(fx, enemyCountered = false) {
      if (!fx) return
      const screenEl = root.querySelector('.cr-battle-screen')
      const allyCards = root.querySelectorAll('.cr-ally-unit')
      let actorRect = null
      let beamColor = fx.elemColor || '#ff5d9e'
      const elem = fx.element || '火'
      const isUltMove = fx.fxKind === 'ult' || fx.fxKind === 'ult-hybrid' || fx.moveType === 'ult' || fx.moveType === 'dualUlt'
      const tier = isUltMove
        ? 'ult'
        : fx.overdrive || fx.fxKind === 'overdrive'
          ? 'overdrive'
          : fx.moveType === 'skill' || fx.fxKind === 'incense' || fx.fxKind === 'drain'
            ? 'skill'
            : 'basic'
      const isSupportOnly = fx.fxKind === 'heal' || fx.fxKind === 'shield' || fx.fxKind === 'caress'

      if (Number.isInteger(fx.actorIdx) && fx.actorIdx >= 0 && allyCards[fx.actorIdx]) {
        const actorCard = allyCards[fx.actorIdx]
        actorRect = actorCard.getBoundingClientRect()
        const actHero = battle?.allies?.[fx.actorIdx]?.hero
        if (actHero && ELEM_META[actHero.element]) beamColor = ELEM_META[actHero.element].color
        if (!isSupportOnly) {
          actorCard.classList.remove('is-lunging')
          void actorCard.offsetWidth
          actorCard.classList.add('is-lunging')
        }
      }

      // 治愈 / 护盾 / 宠幸：全队 3D 圣莲法阵 + 通天圣泉体积光柱 + 双螺旋丝带 / 六边形水晶蜂巢护罩！
      if (isSupportOnly) {
        emitSupportAuraOnAllies(fx.fxKind, Number.isInteger(fx.targetAllyIdx) ? fx.targetAllyIdx : null, elem)
        return
      }

      // 吸血摄魂战技（莉莉丝 / 瑟琳娜）与复合治愈奥义：从受创敌军胸口抽出鲜红摄魂丝带飞回全队并升起回春圣泉！
      if (fx.fxKind === 'drain' || fx.fxKind === 'ult-hybrid') {
        scheduleFx(() => {
          const hitEnemy = root.querySelector(`.cr-enemy-card[data-eidx="${fx.targetIdx}"]`) || root.querySelector('.cr-enemy-card:not(.is-dead)')
          if (hitEnemy && fx.fxKind === 'drain') {
            const er = hitEnemy.getBoundingClientRect()
            root.querySelectorAll('.cr-ally-unit:not(.is-ko)').forEach((ac, ai) => {
              scheduleFx(() => emitCastAndProjectiles(ac.getBoundingClientRect(), er, { elem: '月', tier: 'skill', isReverse: true }), ai * 45)
            })
          }
          scheduleFx(() => emitSupportAuraOnAllies('heal', null, elem), fx.fxKind === 'drain' ? 210 : 120)
        }, 160)
      }

      if (Number.isInteger(fx.assistIdx) && fx.assistIdx >= 0 && allyCards[fx.assistIdx]) {
        scheduleFx(() => {
          const assistCard = root.querySelectorAll('.cr-ally-unit')[fx.assistIdx]
          if (assistCard) {
            assistCard.classList.remove('is-chain-assist')
            void assistCard.offsetWidth
            assistCard.classList.add('is-chain-assist')
          }
        }, 210)
      }
      const brokeSet = new Set(Array.isArray(fx.brokeIndices) ? fx.brokeIndices : [])
      if (brokeSet.size) {
        brokeSet.forEach((bIdx) => {
          const bNode = root.querySelector(`.cr-enemy-card[data-eidx="${bIdx}"]`)
          if (bNode) {
            bNode.classList.remove('is-break-flash')
            void bNode.offsetWidth
            bNode.classList.add('is-break-flash')
          }
        })
      }

      const isHeavyMove = !!(fx.crit || fx.overdrive || isUltMove || tier === 'skill' || brokeSet.size)

      // 绘制从出招女伴射向敌阵的弧形多束流光弹道 + 变宽月牙刀罡连斩 + 属性通天光柱 + 顿帧 Hit-Stop
      if (screenEl && fx.scope !== 'allies') {
        const hitTargetNode = (n, eIdx, delay = 0) => {
          scheduleFx(() => {
            const nr = n.getBoundingClientRect()
            if (actorRect) emitCastAndProjectiles(actorRect, nr, { color: beamColor, elem, tier })
            flashEnemyImpact(n, isHeavyMove)
            scheduleFx(() => {
              const curR = n.getBoundingClientRect()
              if (curR.width) {
                emitImpactBurst(curR.left + curR.width * 0.5, curR.top + curR.height * 0.5, {
                  color: beamColor,
                  elem,
                  tier,
                  count: isUltMove ? 130 : fx.overdrive ? 105 : tier === 'skill' ? 84 : 56,
                  isCrit: isHeavyMove,
                  isBreak: brokeSet.has(eIdx),
                  isUlt: isUltMove,
                  footY: curR.bottom - 18,
                })
                if (screenEl.isConnected && isHeavyMove) {
                  const sRect = screenEl.getBoundingClientRect()
                  const flash = document.createElement('div')
                  flash.className = 'cr-impact-flash'
                  const ix = (((curR.left + curR.width * 0.5 - sRect.left) / Math.max(1, sRect.width)) * 100).toFixed(1)
                  const iy = (((curR.top + curR.height * 0.48 - sRect.top) / Math.max(1, sRect.height)) * 100).toFixed(1)
                  flash.style.cssText = `--ix:${ix}%;--iy:${iy}%;--ic:${beamColor}99`
                  screenEl.appendChild(flash)
                  scheduleFx(() => flash.remove(), 290)
                }
              }
            }, actorRect ? 105 : 40)
            if ((fx.hits || 1) > 1 && fx.totalDmg > 0) {
              const perEnemyDmg = fx.scope === 'all-enemies' ? Math.round(fx.totalDmg / Math.max(1, root.querySelectorAll('.cr-enemy-card:not(.is-dead)').length)) : fx.totalDmg
              spawnCascadingSubHits(n, perEnemyDmg, fx.hits, beamColor)
            }
          }, delay)
        }

        if (fx.scope === 'all-enemies') {
          const nodes = root.querySelectorAll('.cr-enemy-card')
          nodes.forEach((n, idx) => {
            if (!n.classList.contains('is-dead') || brokeSet.has(idx) || n.querySelector('.cr-float-num')) {
              hitTargetNode(n, Number(n.dataset.eidx ?? idx), idx * 75)
            }
          })
        } else {
          const node = root.querySelector(`.cr-enemy-card[data-eidx="${fx.targetIdx}"]`) || root.querySelector('.cr-enemy-card:not(.is-dead)')
          if (node) hitTargetNode(node, Number(node.dataset.eidx ?? fx.targetIdx), 0)
        }

        // 破盾姐妹双飞连携：从援护姐妹射出第二波粉金交叉月牙追击斩！
        if (fx.chain && Number.isInteger(fx.assistIdx) && fx.assistIdx >= 0 && allyCards[fx.assistIdx]) {
          scheduleFx(() => {
            const assistCard = root.querySelectorAll('.cr-ally-unit')[fx.assistIdx]
            const cNode = root.querySelector(`.cr-enemy-card[data-eidx="${fx.chain.targetIdx}"]`) || root.querySelector('.cr-enemy-card')
            if (assistCard && cNode) {
              const ar = assistCard.getBoundingClientRect()
              const cr = cNode.getBoundingClientRect()
              const aElem = fx.chain.assistHero?.element || '火'
              emitCastAndProjectiles(ar, cr, { elem: aElem, tier: 'skill' })
              scheduleFx(() => {
                emitImpactBurst(cr.left + cr.width * 0.52, cr.top + cr.height * 0.46, {
                  elem: aElem,
                  tier: 'skill',
                  count: 82,
                  isCrit: true,
                  footY: cr.bottom - 18,
                })
              }, 95)
            }
          }, 235)
        }
      }

      // 五属性异色【合欢元素反应】专属双色交叠大曼陀罗爆发与浮空宝石反应徽章！
      if (Array.isArray(fx.reactions) && fx.reactions.length && ensureFxCanvas()) {
        fx.reactions.forEach((rxn, ri) => {
          scheduleFx(() => {
            const rNode = root.querySelector(`.cr-enemy-card[data-eidx="${rxn.enemyIdx}"]`) || root.querySelector('.cr-enemy-card:not(.is-dead)')
            if (rNode) {
              const rr = rNode.getBoundingClientRect()
              if (rr.width) {
                const rx = rr.left + rr.width * 0.5
                const ry = rr.top + rr.height * 0.44
                cinematics.push(
                  {
                    kind: 'magicCircle',
                    x: rx,
                    y: ry,
                    r0: 54,
                    r1: 168,
                    squash: 0.88,
                    lw: 4.4,
                    color: rxn.color,
                    sub: rxn.sub,
                    style: rxn.key === 'aurora' || rxn.key === 'vaporize' ? 'lotus' : 'star',
                    spin: 4.8,
                    age: 0,
                    life: 0.72,
                  },
                  {
                    kind: 'starFlare',
                    x: rx,
                    y: ry,
                    radius: 175,
                    rays: 8,
                    rot: Math.PI / 8,
                    color: rxn.color,
                    sub: rxn.sub,
                    age: 0,
                    life: 0.58,
                  },
                )
                shockwaves.push({
                  x: rx,
                  y: ry,
                  r0: 20,
                  r1: 215,
                  lw: 7,
                  color: rxn.sub,
                  alpha: 0.95,
                  age: 0,
                  life: 0.55,
                })
                for (let p = 0; p < 34; p++) {
                  const ang = (p / 34) * Math.PI * 2 + Math.random() * 0.18
                  const spd = 160 + Math.random() * 340
                  const shape =
                    rxn.key === 'firestorm'
                      ? p % 2 === 0
                        ? 'flame'
                        : 'petal'
                      : rxn.key === 'vaporize'
                        ? p % 2 === 0
                          ? 'bubble'
                          : 'flame'
                        : rxn.key === 'aurora'
                          ? p % 2 === 0
                            ? 'cross'
                            : 'feather'
                          : p % 2 === 0
                            ? 'heart'
                            : 'shard'
                  pushParticle({
                    shape,
                    x: rx,
                    y: ry,
                    vx: Math.cos(ang) * spd,
                    vy: Math.sin(ang) * spd - 60,
                    gy: shape === 'flame' || shape === 'bubble' ? -60 : 280,
                    drag: 0.94,
                    size: 9 + Math.random() * 6,
                    rot: Math.random() * 6.28,
                    vrot: 8,
                    shrink: true,
                    color: p % 2 === 0 ? rxn.color : rxn.sub,
                    age: 0,
                    life: 0.62 + Math.random() * 0.28,
                  })
                }
                kickParticleLoop()

                const stageBox = rNode.querySelector('.cr-foe-stage') || rNode
                const badge = document.createElement('div')
                badge.className = 'cr-reaction-toast'
                badge.style.cssText = `--rc:${rxn.color};--rs:${rxn.sub}`
                badge.innerHTML = `<small>${rxn.markElem} × ${rxn.hitElem}</small><b>✦ ${rxn.name} ✦</b>`
                stageBox.appendChild(badge)
                scheduleFx(() => badge.remove(), 1150)
              }
            }
            if (rxn.healedAllyIdx >= 0) {
              emitSupportAuraOnAllies('heal', rxn.healedAllyIdx, '光')
            }
          }, 125 + ri * 70)
        })
      }

      // 首领二阶狂暴觉醒震波特效：自首领脚下与胸口轰然炸开深渊血雷与黄金赤红魔潮光环！
      if (fx.phaseAwakened && ensureFxCanvas()) {
        const bossNode = root.querySelector('.cr-enemy-card:last-child') || root.querySelector('.cr-enemy-card:not(.is-dead)')
        if (bossNode) {
          const br = bossNode.getBoundingClientRect()
          if (br.width) {
            const bx = br.left + br.width * 0.5
            const by = br.top + br.height * 0.46
            cinematics.push(
              {
                kind: 'abyssLightning',
                x: bx,
                yTop: 0,
                yBot: by + 40,
                seed: 1.9,
                age: 0,
                life: 0.68,
              },
              {
                kind: 'magicCircle',
                x: bx,
                y: br.bottom - 16,
                r0: 85,
                r1: 220,
                squash: 0.34,
                lw: 4.8,
                color: '#ff245e',
                sub: '#ffe074',
                style: 'star',
                spin: -4.2,
                age: 0,
                life: 0.92,
              },
            )
            shockwaves.push({
              x: bx,
              y: by,
              r0: 32,
              r1: 520,
              lw: 9,
              color: '#ff2e6e',
              alpha: 0.95,
              age: 0,
              life: 0.62,
            })
            kickParticleLoop()
          }
        }
      }

      // 敌军同步反击回合（自动模式或极速模式）
      if (enemyCountered && screenEl) {
        scheduleFx(() => triggerEnemyAttackVisuals(), 260)
      }

      if (screenEl) {
        const punchCls = fx.shake || brokeSet.size || fx.overdrive ? 'is-heavy-impact' : 'is-zoom-punch'
        screenEl.classList.remove('is-shaking', 'is-zoom-punch', 'is-heavy-impact')
        void screenEl.offsetWidth
        screenEl.classList.add(punchCls)
        clearTimeout(shakeTimer)
        shakeTimer = setTimeout(() => screenEl.classList.remove('is-shaking', 'is-zoom-punch', 'is-heavy-impact'), 430)
      }
    }

    function settleVictory() {
      if (!battle || battle.phase !== 'win' || victoryReport) return
      const stg = battle.stage
      const isAbyss = !!stg.isAbyssTrial
      const isHard = !!battle.hardMode
      const af = isAbyss ? battle.abyssAffix || ABYSS_AFFIXES[0] : ABYSS_AFFIXES[0]
      const {first,tickets,gainXp,gainBond,gainGifts,earnedStars}=rewardPlan({
        id:stg.id,cleared:cs.cleared,abyss:isAbyss,hard:isHard,boss:!!stg.isBoss,xp:stg.xp,tickets:stg.rewardTickets,
        bonusGifts:af.bonusGifts||0,bonusTickets:af.bonusTickets||0,mult:af.xpMult||1,
        alive:battle.allies.every(a=>a.alive),round:battle.round})
      const oldCmdLv = commanderLevel(cs)
      cs.commanderXp += gainXp
      cs.gifts = (cs.gifts || 0) + gainGifts

      const levelUps = []
      for (const a of battle.allies) {
        const beforeLv = heroLevel(st, cs, a.id)
        addHeroProgress(st, cs, a.id, gainXp, gainBond)
        const afterLv = heroLevel(st, cs, a.id)
        const afterStats = levelStats(a.hero, afterLv)
        levelUps.push({
          hero: a.hero,
          beforeLv,
          afterLv,
          leveled: afterLv > beforeLv,
          hp: afterStats.maxHp,
          atk: afterStats.atk,
        })
      }

      if (first) cs.cleared.push(stg.id)
      if (isAbyss) cs.abyssClears = (cs.abyssClears || 0) + 1
      const allAlive = battle.allies.every((a) => a.alive)
      if (!isAbyss) {
        cs.stars ||= {}
        cs.stars[stg.id] = Math.max(cs.stars[stg.id] || 0, earnedStars)
      }
      st.pool.tickets = (st.pool.tickets || 0) + tickets

      const loot=lootPlan(stg,first,cs,allOwnedIds(st,cs))
      const unlockedOutfit=loot.outfit ? stg.unlockOutfit : null
      const unlockedVideo=loot.video ? stg.unlockVideo : null
      if (unlockedOutfit) cs.outfits.push(unlockedOutfit.art)
      if (unlockedVideo) cs.videos.push(unlockedVideo.key)
      let giftedHero = null
      if (loot.hero) {
        if (!cs.owned.includes(stg.giftHero)) cs.owned.push(stg.giftHero)
        cs.crusadeRoster ||= []
        if (!cs.crusadeRoster.includes(stg.giftHero)) cs.crusadeRoster.push(stg.giftHero)
        giftedHero = heroById(stg.giftHero)
      }
      const unlockedRelicsNow = syncUnlockedRelics(st, cs)

      persistBoth()
      ctx.refreshBar?.()
      sfx?.('win')

      victoryReport = {
        first,
        stars: earnedStars,
        allAlive,
        roundsUsed: battle.round,
        tickets,
        gainXp,
        gainGifts,
        oldCmdLv,
        newCmdLv: commanderLevel(cs),
        levelUps,
        mvpSummary: computeBattleMvp(battle),
        unlockedOutfit,
        unlockedVideo,
        giftedHero,
        unlockedRelic: unlockedRelicsNow[0] || null,
      }
    }

    function prepareOrbIfDropped(orbDrop) {
      if (!orbDrop || !battle || battle.phase !== 'play') return
      clearTimeout(orbTimer)
      activeOrb = { kind: orbDrop.kind || 'lust', enemyIdx: orbDrop.enemyIdx ?? battle.targetIdx }
      const autoCollectMs = speedMul === 3 ? 650 : speedMul === 2 ? 1400 : 2300
      orbTimer = setTimeout(() => {
        if (activeOrb) handleOrbPickup(true)
      }, autoCollectMs)
    }

    function handleOrbPickup(isAuto = false) {
      clearTimeout(orbTimer)
      orbTimer = null
      if (!activeOrb || !battle || battle.phase !== 'play') {
        activeOrb = null
        return
      }
      const orbNode = root.querySelector('.cr-soul-orb')
      const orbRect = orbNode?.getBoundingClientRect()
      const kind = activeOrb.kind
      activeOrb = null
      const res = collectBattleOrb(battle, kind)
      if (!res.ok) return
      playSupportFoley(st, 'caress')
      if (!isAuto) toast?.(res.kind === 'sp' ? `✦ 吸收星能晶珠！战技点 +1` : `♥ 吸收绯欲魂珠！${res.hero.name}绯欲 +12%`)
      render()
      if (orbRect?.width) {
        emitOrbHomingStream(orbRect.left + orbRect.width * 0.5, orbRect.top + orbRect.height * 0.5, res.allyIdx, res.kind)
      }
    }

    function openParryWindowIfNeeded() {
      if (!battle || !battle.enemyTurnPending || battle.phase !== 'play') return
      if (autoMode || speedMul === 3) {
        finishPendingEnemyTurn(false)
        return
      }
      const dangerousFoe =
        battle.enemies.find((e) => e.hp > 0 && !e.broken && (e.intent?.key === 'heavy' || e.intent?.key === 'seduce')) ||
        battle.enemies.find((e) => e.hp > 0 && !e.broken)
      const durationMs = speedMul === 2 ? 780 : 1080
      parryState = {
        startedAt: parryNow(),
        durationMs,
        attackerName: dangerousFoe?.name || '裂隙魔物',
        intentLabel: dangerousFoe?.intent?.key === 'seduce' ? '魅惑榨取 · 引爆催情!' : dangerousFoe?.intent?.label?.split('（')[0] || '猛袭',
        isHeavy: dangerousFoe?.intent?.key === 'heavy' || dangerousFoe?.intent?.key === 'seduce',
      }
      playEnemyWindupCue(st, parryState.isHeavy)
      render()
      clearTimeout(parryTimer)
      parryTimer = setTimeout(() => finishPendingEnemyTurn(false), durationMs)
    }

    function finishPendingEnemyTurn(triggeredByPlayer = false) {
      const snapParry = parryState
      clearTimeout(parryTimer)
      parryTimer = null
      parryState = null
      if (!battle || !battle.enemyTurnPending) return
      let grade = 'miss'
      if (triggeredByPlayer) {
        if (snapParry?.startedAt != null && snapParry.durationMs > 0) {
          const ratio = (parryNow() - snapParry.startedAt) / snapParry.durationMs
          grade = parryTiming(ratio).grade
        } else {
          grade = 'perfect'
        }
      }
      captureHpSnapshot()
      const eRes = resolvePendingEnemyTurn(battle, { parried: grade === 'perfect', grade })
      if (grade === 'perfect') {
        playCombatImpactFoley(st, {
          isParry: true,
          isCrit: true,
          isBreak: (eRes.brokeIndices?.length || 0) > 0,
        })
        if (eRes.defenderHero) playHeroMoveEroticSfx(st, asset, eRes.defenderHero, 'skill')
        if (battle.phase === 'win') settleVictory()
        render()
        animateHpTrails()
        const screenEl = root.querySelector('.cr-battle-screen')
        const allyNode = root.querySelectorAll('.cr-ally-unit')[eRes.defenderIdx ?? 0]
        const foeNode =
          root.querySelector(`.cr-enemy-card[data-eidx="${eRes.counterTargetIdx}"]`) ||
          root.querySelector('.cr-enemy-card:not(.is-dead)')
        if (screenEl && allyNode && foeNode) {
          const ar = allyNode.getBoundingClientRect()
          const fr = foeNode.getBoundingClientRect()
          spawnStrikeBeam(screenEl, ar, fr, '#7df6ff', true)
          flashEnemyImpact(foeNode, true)
          emitImpactBurst(fr.left + fr.width * 0.5, fr.top + fr.height * 0.48, {
            color: '#7df6ff',
            count: 110,
            isCrit: true,
            isParry: true,
            isBreak: (eRes.brokeIndices?.length || 0) > 0,
          })
          screenEl.classList.add('is-heavy-impact')
          clearTimeout(shakeTimer)
          shakeTimer = setTimeout(() => screenEl.classList.remove('is-heavy-impact'), 420)
        }
      } else if (grade === 'guard') {
        playSupportFoley(st, 'shield')
        toast?.('招架减伤 26% · 心形变金时点击或按空格，触发完美弹反！')
        render()
        animateHpTrails()
        if (eRes.enemyTurnHit) triggerEnemyAttackVisuals()
      } else {
        if (eRes.enemyTurnHit) {
          playCombatImpactFoley(st, { isCrit: false, element: '月', delayMs: 70 })
          playEroticSfx(st, asset, battle.lastAllyStrip ? 'erotic_strip_gasp.mp3' : 'erotic_hit.mp3', battle.lastAllyStrip?.heroId || 0, 90)
        }
        render()
        animateHpTrails()
        if (eRes.enemyTurnHit) triggerEnemyAttackVisuals()
      }
      scheduleAutoIfNeeded()
    }

    function performCommanderMove(cmdKey, targetAllyIdx = null) {
      if (!battle || battle.phase !== 'play' || activeCutin || parryState || battle.enemyTurnPending) return
      captureHpSnapshot()
      const actorBefore = battle.allies[Number.isInteger(targetAllyIdx) ? targetAllyIdx : battle.activeIdx]
      const res = commanderAct(battle, cmdKey, targetAllyIdx)
      if (!res.ok) {
        toast?.(res.reason)
        return
      }
      const voiceHeroId = res.targetHero?.id || actorBefore?.id || 0
      if (res.heartbeat) playHeartbeat(st, true)
      if (cmdKey === 'caress') {
        caressAltToggle = (caressAltToggle + 1) % 2
        playSupportFoley(st, 'caress')
        playEroticSfx(st, asset, caressAltToggle ? 'erotic_caress.mp3' : 'erotic_kiss.mp3', voiceHeroId, 0)
      } else if (cmdKey === 'nectar') {
        // 甘露共饮：清澈圣泉水滴 + 大九和弦竖琴治愈琶音 + 轻柔舒缓吐息
        playSupportFoley(st, 'heal')
        playSoftSupportVoice(st, asset, heroById(voiceHeroId || 2), 'heal')
      } else {
        playCombatImpactFoley(st, {
          isCrit: true,
          isBreak: (res.fx?.brokeIndices?.length || 0) > 0,
          element: '月',
          delayMs: 65,
        })
        playEroticSfx(st, asset, 'erotic_skill_3.mp3', 9, 0)
      }
      render()
      if (cmdKey === 'caress') {
        const cIdx = Number.isInteger(targetAllyIdx) ? targetAllyIdx : battle.activeIdx
        triggerPortraitFlutter(`ally-${cIdx}`, 'flutter')
      } else if (cmdKey === 'incense') {
        battle.enemies.forEach((f, ei) => { if (f.hasPartStrip && f.hp > 0) triggerPortraitFlutter(`boss-${ei}`, 'flutter') })
      } else {
        battle.allies.forEach((al, ai) => { if (al.alive) triggerPortraitFlutter(`ally-${ai}`, 'double') })
      }
      animateHpTrails()
      triggerBattleVisualFx(res.fx)
    }

    function performPlayerMove(moveType) {
      if (!battle || battle.phase !== 'play' || activeCutin || parryState || battle.enemyTurnPending) return
      captureHpSnapshot()
      const actingIdxBefore = battle.activeIdx
      const targetIdxBefore = battle.targetIdx
      const actingHero = battle.allies[battle.activeIdx]?.hero
      const shouldDeferHighThreat =
        !autoMode &&
        speedMul < 3 &&
        battle.enemies.some((e) => e.hp > 0 && !e.broken && (e.intent?.key === 'heavy' || e.intent?.key === 'seduce' || e.enraged))
      const res = act(battle, moveType, { deferEnemyTurn: shouldDeferHighThreat, interactiveStrip: !autoMode })
      if (!res.ok) {
        toast?.(res.reason)
        return
      }
      triggerPortraitFlutter(`ally-${actingIdxBefore}`, 'single')
      if (battle.enemies[targetIdxBefore]?.hasPartStrip && battle.enemies[targetIdxBefore]?.hp > 0) {
        triggerPortraitFlutter(`boss-${targetIdxBefore}`, res.justStrippedPart ? 'flutter' : 'double')
      }
      const heroForVoice = res.actorHero || actingHero
      const cutinDur = speedMul === 3 ? 460 : speedMul === 2 ? 720 : 1380
      const reactDelay = speedMul === 3 ? 200 : speedMul === 2 ? 310 : 500
      const isSupportSkill = res.fx?.fxKind === 'heal' || res.fx?.fxKind === 'shield'
      const hasBreak = (res.fx?.brokeIndices?.length || 0) > 0

      if (res.cutin) {
        activeCutin = res.cutin
        sfx?.('UR')
        playHeartbeat(st, true)
        playHeroMoveEroticSfx(st, asset, heroForVoice, 'ult')
        if (res.cutin.isDual && res.cutin.partnerHero) {
          playEroticSfx(st, asset, 'erotic_climax.mp3', res.cutin.partnerHero.id, Math.round(cutinDur * 0.34))
        }
        render()
        if (ensureFxCanvas()) {
          const vw = window.innerWidth || 1280
          const vh = window.innerHeight || 800
          for (let i = 0; i < 28; i++) {
            pushParticle({
              shape: i % 3 === 0 ? 'heart' : 'petal',
              x: Math.random() * vw,
              y: vh * 0.2 + Math.random() * vh * 0.65,
              vx: 60 + Math.random() * 140,
              vy: -(40 + Math.random() * 90),
              gy: 45,
              drag: 0.985,
              sway: 45,
              phase: Math.random() * Math.PI * 2,
              rot: Math.random() * Math.PI,
              vrot: 4,
              size: 8 + Math.random() * 6,
              shrink: true,
              color: i % 2 === 0 ? '#ff6aa8' : '#ffe294',
              age: 0,
              life: 0.75 + Math.random() * 0.4,
            })
          }
          kickParticleLoop()
        }
        cutinTimer = setTimeout(() => {
          activeCutin = null
          render()
          animateHpTrails()
          sfx?.('weapon' + (heroForVoice?.fxId || 1))
          playCombatImpactFoley(st, {
            isCrit: true,
            isUlt: true,
            isBreak: hasBreak,
            hits: res.fx?.hits || 4,
            element: res.fx?.element || '火',
            delayMs: 75,
          })
          if (res.justStrippedPart) {
            playEroticSfx(st, asset, 'erotic_strip_gasp.mp3', battle?.bossHero?.id || 16, 130)
          }
          if (res.shyCountered) {
            scheduleFx(() => {
              playCombatImpactFoley(st, { isCrit: false, element: '月' })
              playEroticSfx(
                st,
                asset,
                battle?.lastAllyStrip ? 'erotic_strip_gasp.mp3' : 'erotic_hit.mp3',
                res.shyCountered.allyHeroId || 0,
                80,
              )
              triggerPortraitFlutter(`ally-${actingIdxBefore}`, 'flutter')
            }, 300)
          }
          if (res.fx?.fxKind === 'ult-hybrid') {
            scheduleFx(() => playSupportFoley(st, 'heal'), 220)
          }
          triggerBattleVisualFx(res.fx)
          if (battle?.phase === 'win') {
            scheduleFx(() => {
              if (battle?.phase === 'win') {
                settleVictory()
                render()
              }
            }, 560)
          } else if (battle?.enemyTurnPending) {
            scheduleFx(() => openParryWindowIfNeeded(), 280)
          } else {
            scheduleFx(() => scheduleAutoIfNeeded(), 420)
          }
        }, cutinDur)
        return
      }

      if (isSupportSkill) {
        playSupportFoley(st, res.fx.fxKind)
        playSoftSupportVoice(st, asset, heroForVoice, res.fx.fxKind)
      } else {
        sfx?.('weapon' + (heroForVoice?.fxId || 1))
        playCombatImpactFoley(st, {
          isCrit: !!res.fx?.crit,
          isOverdrive: !!res.fx?.overdrive,
          isBreak: hasBreak,
          hits: res.fx?.hits || 1,
          element: res.fx?.element || '火',
          delayMs: 85,
        })
        if (res.fx?.fxKind === 'drain') {
          scheduleFx(() => playSupportFoley(st, 'heal'), 230)
        }
        playHeroMoveEroticSfx(st, asset, heroForVoice, moveType)
      }

      if (res.enteredKnead) {
        kneadTravel = 0
        lastKneadPt = null
        playHeartbeat(st, true)
        playEroticSfx(st, asset, 'erotic_caress.mp3', battle.allies[0]?.id || heroForVoice?.id || 0, Math.min(280, reactDelay))
      } else if (res.justRedressedPart) {
        playEroticSfx(st, asset, 'erotic_hit.mp3', battle.bossHero?.id || 16, reactDelay)
      } else if (res.bossStripped) {
        playEroticSfx(st, asset, 'erotic_strip_gasp.mp3', battle.bossHero?.id || 0, reactDelay)
      } else if (res.chain?.assistHero) {
        scheduleFx(() => {
          playCombatImpactFoley(st, { isCrit: true, hits: 2, element: res.chain.assistHero.element })
        }, 235)
        playHeroMoveEroticSfx(st, asset, res.chain.assistHero, 'skill', reactDelay)
      } else if (res.enemyTurnHit) {
        playCombatImpactFoley(st, { isCrit: false, element: '月', delayMs: 260 })
        playEroticSfx(st, asset, battle.lastAllyStrip ? 'erotic_strip_gasp.mp3' : 'erotic_hit.mp3', battle.lastAllyStrip?.heroId || 0, reactDelay + 40)
      }
      if (battle.phase === 'win') settleVictory()
      render()
      animateHpTrails()
      triggerBattleVisualFx(res.fx, !!res.enemyTurnHit)
      if (res.enemyTurnPending) {
        scheduleFx(() => openParryWindowIfNeeded(), speedMul === 2 ? 220 : 340)
      } else {
        scheduleAutoIfNeeded()
      }
    }

    function scheduleAutoIfNeeded() {
      clearTimeout(autoTimer)
      if (!autoMode || tab !== 'battle' || !battle || battle.phase !== 'play' || activeCutin || battleIntro || parryState) return
      if (battle.enemyTurnPending) {
        finishPendingEnemyTurn(false)
        return
      }
      const stepMs = speedMul === 3 ? 230 : speedMul === 2 ? 390 : 680
      autoTimer = setTimeout(() => {
        if (!autoMode || tab !== 'battle' || !battle || battle.phase !== 'play' || activeCutin) return
        if (battle.kneadState?.active) {
          kneadBossPart(battle, 50)
          performPlayerMove(findDualUltPartner(battle) ? 'dualUlt' : 'ult')
          return
        }
        const pick = autoPickMove(battle)
        performPlayerMove(pick)
      }, stepMs)
    }

    // 战前挑逗战术抉择 VN 对峙剧场（立式全身无裁头立绘 + 左右角色气泡对峙 + 双战术前戏卡）
    function renderPreludeOverlay() {
      if (!activePreludeStage || !activePreludeStage.prelude) return ''
      const s = activePreludeStage
      const leadId = cs.squad[0] || 1
      const lead = heroById(leadId) || ROSTER[0]
      const bossH = s.bossHeroId ? heroById(s.bossHeroId) : null
      const foeImg = bossH ? artOf(bossH.id, false) : asset(s.enemyArt || 'form' + s.foeId + '.webp')
      const personalizedScene = String(s.prelude.scene || '').replace(/\{lead\}/g, lead.full)
      const leadVoice = (VOICE_META[lead.voiceType] || VOICE_META[1]).label
      return `<div class="cr-vn-modal is-prelude" role="dialog" aria-label="${s.prelude.title}">
        <div class="cr-vn-stage is-prelude-theater" style="--vn-bg:url('${asset(s.bg)}')">
          <div class="cr-pt-top">
            <div class="cr-pt-title-group">
              <span class="cr-pt-kicker">♥ 战前遭遇 · ${s.code}</span>
              <h3>${s.prelude.title}</h3>
              <div class="cr-weak-row">
                <span>弱点</span>
                ${s.weak.map((w) => `<em style="--ec:${ELEM_META[w].color}">${crElemSvg(w)} ${w}</em>`).join('')}
              </div>
            </div>
            <button type="button" class="cr-pill" data-cr="prelude-go" data-val="${s.id}:none">跳过剧情直入战斗 »</button>
          </div>

          <div class="cr-pt-arena">
            <div class="cr-pt-portrait is-ally" style="--ec:${(ELEM_META[lead.element] || ELEM_META.火).color}">
              <img src="${artOf(lead.id, wearsStripInField(lead.id))}" alt="${lead.full}" loading="eager" decoding="sync">
              <div class="cr-pt-plate">
                <span>我方领队 · ${lead.rank} ${ELEM_META[lead.element].icon}${lead.element}</span>
                <strong>${lead.full}</strong>
                <small>${lead.personaTag}</small>
              </div>
            </div>

            <div class="cr-pt-center">
              <p class="cr-pt-narration">${personalizedScene}</p>

              <blockquote class="cr-pt-speech is-foe">
                <header>
                  <b>⚔ ${bossH ? bossH.full : s.name}</b>
                  <em>${s.stripPoseArt ? '♥ 可三部位揉捏脱衣' : s.vanguard ? `协防：${s.vanguard.name}` : `推荐 Lv.${s.recLv}`}</em>
                </header>
                <p>${s.prelude.enemyLine}</p>
              </blockquote>

              <div class="cr-pt-vs-divider" aria-hidden="true">
                <i></i><span>⚔ VS ⚔</span><i></i>
              </div>

              <blockquote class="cr-pt-speech is-ally">
                <header>
                  <b>♥ ${lead.full}</b>
                  <em>🎙 ${leadVoice}</em>
                </header>
                <p>${lead.whisper}</p>
              </blockquote>
            </div>

            <div class="cr-pt-portrait is-foe ${bossH ? 'is-boss-girl' : 'is-monster'}">
              <img src="${foeImg}" alt="${s.name}" loading="eager" decoding="sync">
              <div class="cr-pt-plate">
                <span>${s.isBoss ? '章节女首领' : '裂隙拦路敌军'} · Lv.${s.recLv}</span>
                <strong>${s.name}</strong>
                <small>${s.unlockNote}</small>
              </div>
            </div>
          </div>

          <div class="cr-pt-choices">
            <button type="button" class="cr-vn-choice is-pink" data-cr="prelude-go" data-val="${s.id}:lust">
              <div class="cr-pt-cicon" aria-hidden="true">💋</div>
              <div class="cr-pt-cbody">
                <strong>贴身爱抚「${lead.name}」出击</strong>
                <div class="cr-pt-ctags"><em>♥ 开局 78% 绯欲</em><em>⚔ 2 回合攻击 +22%</em></div>
              </div>
            </button>
            <button type="button" class="cr-vn-choice is-gold" data-cr="prelude-go" data-val="${s.id}:shred">
              <div class="cr-pt-cicon" aria-hidden="true">🍷</div>
              <div class="cr-pt-cbody">
                <strong>倾洒催情秘香削弱敌防</strong>
                <div class="cr-pt-ctags">${s.stripPoseArt ? '<em>👙 防备心 -28%</em>' : ''}<em>💥 护盾 -1 层</em><em>🩸 2 回合易伤 +25%</em></div>
              </div>
            </button>
          </div>
        </div>
      </div>`
    }

    // 女皇首领战后臣服调教 VN 演出弹层
    function renderSurrenderOverlay() {
      if (!activeSurrender) return ''
      const { stage: s, pickedIdx } = activeSurrender
      const bossH = heroById(s.bossHeroId)
      if (!bossH || !s.surrender) return ''
      const picked = pickedIdx != null ? s.surrender.choices[pickedIdx] : null
      return `<div class="cr-vn-modal is-surrender" role="dialog" aria-label="${s.surrender.title}">
        <div class="cr-vn-stage is-boudoir-vn" style="--vn-bg:url('${asset(s.bg)}')">
          <div class="cr-vn-top">
            <span>♥ 战后臣服调教 · ${bossH.full}</span>
            <button type="button" class="cr-pill" data-cr="close-surrender">返回 ×</button>
          </div>
          <div class="cr-surrender-layout">
            <div class="cr-surrender-art">
              <img src="${artOf(bossH.id, true)}" alt="${bossH.full}">
              <span class="cr-boss-blush-tag">♥ 战损褪衣态</span>
            </div>
            <div class="cr-surrender-copy">
              <small>${s.code} · ${s.surrender.title}</small>
              <h3>${bossH.rank} · ${bossH.full}</h3>
              <p class="cr-vn-narration">${s.surrender.scene}</p>
              <blockquote class="is-panting"><b>${bossH.name}：</b>${picked ? picked[1] : s.surrender.bossQuote}</blockquote>
              ${picked ? `<div class="cr-surrender-after">
                <p>✦ 已彻底臣服（好感 <b>+4</b> · 褪衣 CG 已收录）</p>
                <div class="cr-ph-btns">
                  ${s.unlockVideo ? `<button type="button" class="ctl gold" data-cr="surrender-to-video" data-val="${s.id}">🎬 播放侍寝视频 →</button>` : ''}
                  <button type="button" class="ctl" data-cr="surrender-pick" data-val="${1 - pickedIdx}">换一种方式</button>
                  <button type="button" class="ctl" data-cr="close-surrender">完成</button>
                </div>
              </div>` : `<div class="cr-vn-choices">
                ${s.surrender.choices.map(([choiceLabel], idx) => `<button type="button" class="cr-vn-choice ${idx === 0 ? 'is-pink' : 'is-gold'}" data-cr="surrender-pick" data-val="${idx}">
                  <strong>♥ 0${idx + 1} · ${choiceLabel}</strong>
                  <span>好感 +4</span>
                </button>`).join('')}
              </div>`}
            </div>
          </div>
        </div>
      </div>`
    }

    function renderVideoOverlay() {
      if (!activeVideoModal) return ''
      return `<div class="cr-video-modal" role="dialog" aria-label="${activeVideoModal.title}">
        <div class="cr-vm-box">
          <div class="cr-vm-head">
            <div><small>♥ 剧情视频节点已触发</small><h3>${activeVideoModal.title}</h3></div>
            <button type="button" class="ctl gold" data-cr="close-video">完成鉴赏 ×</button>
          </div>
          <div class="cr-vm-stage">
            <video src="${asset(activeVideoModal.file)}" controls autoplay playsinline ${st.music ? '' : 'muted'}></video>
          </div>
          <p class="cr-vm-caption">${activeVideoModal.caption}</p>
        </div>
      </div>`
    }

    // 20 角色专属「闺房夜话 / 侍寝小剧场」双选互动弹层
    function renderTrystOverlay() {
      if (!activeTryst) return ''
      const h = heroById(activeTryst.heroId)
      const tryst = trystForHero(activeTryst.heroId)
      if (!h || !tryst) return ''
      const pickedIdx = activeTryst.pickedIdx
      const picked = pickedIdx != null ? tryst.choices[pickedIdx] : null
      const useStrip = !!h.stripArt && (picked != null || wearsStripInField(h.id) || haremStripped)
      const vMeta = VOICE_META[h.voiceType] || VOICE_META[1]
      return `<div class="cr-vn-modal is-tryst" role="dialog" aria-label="${h.full} · ${tryst.title}">
        <div class="cr-vn-stage is-boudoir-vn" style="--vn-bg:url('${asset(tryst.bg || 'view7.webp')}')">
          <div class="cr-vn-top">
            <span>🌙 闺房侍寝小剧场 · ${h.full}（🎙 ${vMeta.label}）</span>
            <button type="button" class="cr-pill" data-cr="close-tryst">返回闺房 ×</button>
          </div>
          <div class="cr-surrender-layout">
            <div class="cr-surrender-art">
              <img src="${artOf(h.id, useStrip)}" alt="${h.full}">
              <span class="cr-boss-blush-tag">♥ ${useStrip ? '私密褪衣侍寝态' : '烛光微醺侍寝态'}</span>
            </div>
            <div class="cr-surrender-copy">
              <small>${h.personaTag} · 好感 ♥ ${heroBond(st, cs, h.id)}</small>
              <h3>${h.rank} · ${h.full} · 《${tryst.title}》</h3>
              <p class="cr-vn-narration">${tryst.scene}</p>
              <blockquote class="is-panting"><b>${h.name}：</b>${picked ? picked[1] : tryst.leadQuote}</blockquote>
              ${picked ? `<div class="cr-surrender-after">
                <p>✦ ${activeTryst.firstClear ? `首次夜话完成（好感 <b>+4</b> · 经验 <b>+60</b>）` : `重温闺房夜话 ♥`}</p>
                <div class="cr-ph-btns">
                  <button type="button" class="ctl gold" data-cr="tryst-to-boudoir" data-val="${h.id}">🔍 全屏直触 →</button>
                  <button type="button" class="ctl" data-cr="tryst-pick" data-val="${1 - pickedIdx}">换一种方式</button>
                  <button type="button" class="ctl" data-cr="close-tryst">完成</button>
                </div>
              </div>` : `<div class="cr-vn-choices">
                ${tryst.choices.map(([choiceLabel], idx) => `<button type="button" class="cr-vn-choice ${idx === 0 ? 'is-pink' : 'is-gold'}" data-cr="tryst-pick" data-val="${idx}">
                  <strong>♥ 0${idx + 1} · ${choiceLabel}</strong>
                  <span>${cs.completedTrysts?.includes(h.id) ? '重温回应' : '首次 +4♥ · +60经验'}</span>
                </button>`).join('')}
              </div>`}
            </div>
          </div>
        </div>
      </div>`
    }

    // 全屏烛光闺房私密直触侍寝剧场（含 2.5D 视线微视差追随、肌肤潮红升温、香汗微光与三段快感敏锐度）
    function renderFullscreenBoudoir() {
      if (!haremFullscreen) return ''
      const h = heroById(inspectedHeroId) || ROSTER[0]
      const bond = heroBond(st, cs, h.id)
      const showStrip = h.stripArt && haremStripped
      const pleasure = Math.min(100, pleasureByHero[h.id] || 0)
      const pStage = pleasure >= 80 ? 3 : pleasure >= 40 ? 2 : 1
      const pLabel = pStage === 3 ? '三阶 · 潮红绝顶 ♥' : pStage === 2 ? '二阶 · 娇喘濡湿' : '一阶 · 微醺耳热'
      const vMeta = VOICE_META[h.voiceType] || VOICE_META[1]
      const blushAlpha = (0.14 + (pleasure / 100) * 0.56).toFixed(2)
      const sweatAlpha = pleasure >= 35 ? Math.min(0.95, (pleasure - 25) / 72).toFixed(2) : '0'
      return `<div class="cr-boudoir-theater stage-${pStage}" role="dialog" aria-label="${h.full}全屏闺房侍寝">
        <div class="cr-bt-embers" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
        <div class="cr-bt-top">
          <div>
            <span>♥ 2.5D 烛光直触 · 🎙 ${vMeta.label}</span>
            <h3>${h.rank} · ${h.full} <em>好感 ♥ ${bond}</em></h3>
          </div>
          <div class="cr-bt-ctrls">
            <button type="button" class="ctl" data-cr="audition-voice" data-val="${h.id}:tease" title="试听真人挑逗微喘声线">🔊 微喘</button>
            <button type="button" class="ctl" data-cr="audition-voice" data-val="${h.id}:climax" title="试听真人绝顶娇啼">♥ 绝顶</button>
            ${h.stripArt ? `<button type="button" class="ctl ${showStrip ? 'gold' : ''}" data-cr="toggle-strip">👗 ${showStrip ? '切回盛装' : '褪衣CG'}</button>` : ''}
            <button type="button" class="ctl gold" data-cr="toggle-fullscreen-boudoir">退出 ×</button>
          </div>
        </div>
        <div class="cr-bt-stage">
          <div class="cr-bt-figure ${showStrip ? 'is-strip' : ''} ${pStage === 3 ? 'is-climax' : pStage === 2 ? 'is-aroused' : ''}" style="--blush-alpha:${blushAlpha};--sweat-alpha:${sweatAlpha}">
            <img src="${artOf(h.id, showStrip)}" alt="${h.full}" decoding="async">
            ${eyelids(showStrip && h.stripArt ? h.stripArt : 'asset' + h.id + '.webp') ? `<span class="cr-blink-canvas" data-blink-unit="boudoir-${h.id}" data-blink-key="${showStrip && h.stripArt ? h.stripArt : 'asset' + h.id + '.webp'}" data-blink-fit="cover18" data-blink-mood="${pStage >= 2 ? 'aroused' : 'idle'}" aria-hidden="true"><canvas hidden></canvas></span>` : ''}
            <div class="cr-bt-blush" aria-hidden="true"></div>
            <div class="cr-bt-sheen" aria-hidden="true"></div>
            <div class="cr-bt-sweat" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></div>
            <button type="button" class="cr-hotspot is-chest" data-cr="touch-hero" data-val="${h.id}:chest" aria-label="轻揉酥胸"><i>♥</i><span>酥胸</span></button>
            <button type="button" class="cr-hotspot is-waist" data-cr="touch-hero" data-val="${h.id}:waist" aria-label="抚弄纤腰"><i>♥</i><span>纤腰</span></button>
            <button type="button" class="cr-hotspot is-legs" data-cr="touch-hero" data-val="${h.id}:legs" aria-label="摩挲丝袜"><i>♥</i><span>丝袜</span></button>
          </div>
        </div>
        <div class="cr-bt-bottom">
          <div class="cr-bt-pleasure" role="progressbar" aria-valuenow="${pleasure}" aria-valuemin="0" aria-valuemax="100" aria-label="侍寝快感敏锐度">
            <div class="cr-btp-head">
              <b>♥ 快感 ${pleasure}%</b>
              <span>${pLabel}${pStage === 3 ? ' · 绝顶好感 +2' : ''}</span>
            </div>
            <div class="cr-btp-track"><i style="width:${pleasure}%"></i></div>
          </div>
          <div class="cr-bt-whisper">
            <p>${haremTouchQuote || h.boudoirLine}</p>
          </div>
        </div>
      </div>`
    }

    function renderOnboarding() {
      const starters = STARTER_IDS.map((id) => heroById(id)).filter(Boolean)
      return `<div class="cr-onboarding-stage" role="region" aria-label="选择初契伙伴">
        <div class="cr-ob-top">
          <div class="cr-ob-head">
            <small>星 夜 初 契</small>
            <h2>选择初契伙伴</h2>
            <p>结契后与她并肩迎战。首胜可获 <b>3 封契约信</b>，召唤更多伙伴。</p>
          </div>
          <div class="cr-ob-quick">
            <button type="button" class="cr-pill" onclick="window.G&&G.home()">返回大厅</button>
          </div>
        </div>
        <div class="cr-ob-grid">
          ${starters.map((h) => {
            const em = ELEM_META[h.element] || ELEM_META.火
            const vm = VOICE_META[h.voiceType] || VOICE_META[1]
            return `<article class="cr-starter-card" style="--ec:${em.color}">
              <div class="cr-st-art">
                <img src="${artOf(h.id)}" alt="${h.full}" decoding="async">
                <span class="cr-st-elem"><i>${h.rank}</i> ${crElemSvg(h.element)} ${h.element} · ${h.role}</span>
                <em class="cr-st-persona">${h.personaTag}</em>
                <button type="button" class="cr-st-voice" data-cr="preview-starter" data-val="${h.id}" title="试听${h.name}的真人贴耳声线">${crSvg('voice',14)} 试听</button>
              </div>
              <div class="cr-st-body">
                <div class="cr-st-title">
                  <h3>${h.full}</h3>
                  <small>${h.job}</small>
                </div>
                <blockquote class="cr-st-pitch">${({8:'「站到我身后。等它蓄力时，我替你挡下这一击。」',18:'「我先出手，趁它还没站稳，咱们一起拿下它。」',19:'「别急，交给我来治疗。今夜我们有的是时间。」'})[h.id]}</blockquote>
                <button type="button" class="ctl gold cr-st-pick" data-cr="pick-starter" data-val="${h.id}">与${h.name}结契</button>
              </div>
            </article>`
          }).join('')}
        </div>
      </div>`
    }

    function renderStages() {
      const pwr = squadPower()
      const nextStage = STAGES.find((s) => !cs.cleared.includes(s.id)) || STAGES[STAGES.length - 1]
      const curChap = selectedChapter >= 1 && selectedChapter <= 4 ? selectedChapter : nextStage.chapter
      const chapMeta = [
        [1, '第一章 · 星港初遇'],
        [2, '第二章 · 潮汐迷宫'],
        [3, '第三章 · 红绡幻境'],
        [4, '第四章 · 绯夜王座'],
      ]
      const endgameUnlocked = cs.cleared.includes(3) || !!cs.reviewUnlocked
      const nextBossH = nextStage.bossHeroId ? heroById(nextStage.bossHeroId) : null
      const nextPreviewSrc = nextBossH
        ? artOf(nextBossH.id, cs.cleared.includes(nextStage.id) && !!nextBossH.stripArt)
        : asset(nextStage.enemyArt || 'form' + nextStage.foeId + '.webp')
      const emptySlots = Math.max(0, 3 - cs.squad.length)
      const ownedTotal = allOwnedIds(st, cs).length
      const needSummonNudge = cs.cleared.includes(1) && cs.squad.length < 3
      const chapStages = STAGES.filter((s) => s.chapter === curChap)

      return `<div class="cr-hub is-clean-hub">
        <div class="cr-focus-stage-hero">
          <div class="cr-fsh-target">
            <div class="cr-fsh-poster ${nextBossH ? 'is-boss' : ''}">
              <img src="${nextPreviewSrc}" alt="${nextStage.name}" decoding="async">
              <span class="cr-fsh-code">当前目标 · ${nextStage.code}${nextStage.isBoss ? ' 首领脱衣战' : nextStage.stripPoseArt ? ' 部位脱衣首战' : ''}</span>
            </div>
            <div class="cr-fsh-copy">
              <small>${nextStage.chapterName} · 推荐 Lv.${nextStage.recLv}${nextStage.stripPoseArt ? ' · ♥ 支持三部位揉捏脱衣' : ''}</small>
              <h3>${nextStage.name}</h3>
              <div class="cr-weak-row">
                <span>弱点</span>
                ${nextStage.weak.map((w) => `<em style="--ec:${ELEM_META[w].color}">${crElemSvg(w)} ${w}</em>`).join('')}
              </div>
              ${nextStage.chapter>1?'<div class="ec-match">护甲压制 · 命中弱点或触发异色反应可绕过减伤</div>':''}
              <div class="cr-unlock-pill">${crSvg(nextStage.unlockVideo ? 'cinema' : 'heart', 13)}<span>${nextStage.unlockNote} · 首胜 +${nextStage.rewardTickets} 封契约信</span></div>
              <div class="cr-fsh-cta-row">
                <button type="button" class="ctl gold cr-giant-launch" data-cr="start-stage" data-val="${nextStage.id}">${crSvg('swords', 17)} 立即出击 · ${nextStage.code}</button>
                <button type="button" class="ctl" data-cr="tab" data-val="squad">${crSvg('crown', 14)} 编队 (${cs.squad.length}/3)</button>
                <button type="button" class="ctl" data-cr="tab" data-val="gacha">${crSvg('sparkle', 14)} 召唤 (${st.pool.tickets}封)</button>
              </div>
              ${needSummonNudge ? `<div class="cr-ftue-summon-nudge">
                <span>${st.pool.tickets >= 1 ? `♥ 首战告捷！快召唤第 ${cs.squad.length + 1} 位姐妹入队` : ownedTotal > cs.squad.length ? `♥ 已有新姐妹待命，快去补齐 3 人编队` : `♥ 通关获取契约信迎娶新姐妹`}</span>
                ${st.pool.tickets >= 1
                  ? `<button type="button" class="ctl gold" data-cr="tab" data-val="gacha">✦ 去召唤 (${st.pool.tickets}封) →</button>`
                  : ownedTotal > cs.squad.length
                    ? `<button type="button" class="ctl gold" data-cr="tab" data-val="squad">去编队 →</button>`
                    : ''}
              </div>` : ''}
            </div>
          </div>

          <div class="cr-fsh-squad-box">
            <div class="cr-fsh-sq-head">
              <b>同行侍寝宝贝 (${cs.squad.length}/3)</b>
              <span>总战力 ${pwr}</span>
            </div>
            <div class="cr-ph-squad">
              ${cs.squad.map((id) => {
                const h = heroById(id)
                const lv = heroLevel(st, cs, id)
                return `<div class="cr-mini-pillar rank-${h.rank.toLowerCase()}" role="button" tabindex="0" data-cr="inspect-hero" data-val="${id}" aria-label="查看 ${h.full}">
                  <img src="${artOf(id, wearsStripInField(id))}" alt="${h.name}" decoding="async">
                  <em>${h.rank}</em>
                  <span><i class="cr-mp-persona">${h.personaTag}</i><b>${h.name} Lv.${lv}</b></span>
                </div>`
              }).join('')}
              ${Array.from({ length: emptySlots }, (_, idx) => `<button type="button" class="cr-empty-squad-slot" data-cr="tab" data-val="${st.pool.tickets >= 1 ? 'gacha' : 'squad'}">
                <i>+</i>
                <b>空位 0${cs.squad.length + idx + 1}</b>
                <small>${st.pool.tickets >= 1 ? '点击召唤新宝贝' : '通关领信召唤'}</small>
              </button>`).join('')}
            </div>
          </div>
        </div>

        <div class="cr-chapter-browser">
          <div class="cr-chapter-tabs" role="tablist" aria-label="章节切换">
            ${chapMeta.map(([ch, label]) => {
              const chStages = STAGES.filter((s) => s.chapter === ch)
              const chDone = chStages.filter((s) => cs.cleared.includes(s.id)).length
              const unlocked = ch === 1 || cs.cleared.includes((ch - 1) * 3)
              const isOn = curChap === ch && !showAbyssPanel
              return `<button type="button" role="tab" aria-selected="${isOn}" class="cr-chap-tab ${isOn ? 'on' : ''} ${unlocked ? '' : 'is-locked'}" data-cr="select-chapter" data-val="${ch}">
                <b>${unlocked ? '' : '🔒 '}${label}</b>
                <em>${chDone}/3</em>
              </button>`
            }).join('')}
            ${endgameUnlocked ? `
              <button type="button" class="cr-chap-tab is-abyss-tab ${showAbyssPanel ? 'on' : ''}" data-cr="toggle-abyss-panel" aria-pressed="${showAbyssPanel}">
                <b>🔥 深渊蛛皇高难</b>
                <em>${cs.abyssClears || 0}胜</em>
              </button>
              <button type="button" class="cr-chap-tab is-hard-switch ${cs.hardMode ? 'on' : ''}" data-cr="toggle-hard-mode" aria-pressed="${!!cs.hardMode}" title="开启后全关卡同步至队伍等级+2且魔障更厚，胜利额外奖励 +50% 经验与 +1 瓶催情绯香！">
                <b>${cs.hardMode ? '🔥 炼狱死斗：开' : '⚔ 炼狱死斗：关'}</b>
              </button>
            ` : ''}
          </div>

          ${endgameUnlocked && showAbyssPanel ? `<div class="cr-abyss-banner">
            <img src="${asset('enemy_20_arachne_queen.webp')}" alt="绯梦丝巢蛛皇·阿拉克涅" loading="lazy" decoding="async">
            <div class="cr-ab-copy">
              <small>ABYSSAL TRIAL · 高难首领反复讨伐 · 已征服 ${cs.abyssClears || 0} 次</small>
              <strong>${ABYSS_TRIAL_STAGE.name}</strong>
              <div class="cr-weak-row">弱点：${ABYSS_TRIAL_STAGE.weak.map((w) => `<em style="--ec:${ELEM_META[w].color}">${w}</em>`).join('')}</div>
              <div class="cr-abyss-affixes" role="group" aria-label="选择深渊欲望词缀">
                ${ABYSS_AFFIXES.map((af) => {
                  const on = (cs.abyssAffix || 'standard') === af.key
                  return `<button type="button" class="cr-affix-chip ${on ? 'on' : ''}" data-cr="pick-abyss-affix" data-val="${af.key}" aria-pressed="${on}" title="${af.desc}">${af.icon} ${af.name}</button>`
                }).join('')}
              </div>
              <span class="cr-affix-desc">${abyssAffixByKey(cs.abyssAffix).desc}</span>
              <button type="button" class="ctl gold" data-cr="start-abyss">${crSvg('flame', 14)} 挑战蛛皇试炼（${abyssAffixByKey(cs.abyssAffix).name}）</button>
            </div>
          </div>` : `<div class="cr-stage-grid is-chapter-3">
            ${chapStages.map((s) => {
              const won = cs.cleared.includes(s.id)
              const locked = s.id > 1 && !cs.cleared.includes(s.id - 1) && !won
              const isNext = s.id === nextStage.id && !won
              const bossH = s.bossHeroId ? heroById(s.bossHeroId) : null
              const previewSrc = bossH ? artOf(bossH.id, won && !!bossH.stripArt) : asset(s.enemyArt || 'form' + s.foeId + '.webp')
              const starsEarned = cs.stars?.[s.id] || (won ? 3 : 0)
              return `<article class="cr-stage-card ${s.isBoss ? 'is-boss' : ''} ${isNext ? 'is-current-focus' : ''} ${won ? 'is-won' : ''} ${locked ? 'is-locked' : ''}">
                <div class="cr-sc-art ${bossH ? 'is-hero-boss' : 'is-monster'}">
                  <img src="${previewSrc}" alt="${s.name}" loading="lazy" decoding="async">
                  <span class="cr-sc-code">${s.code}${s.isBoss ? ' · 首领脱衣' : s.stripPoseArt ? ' · 部位脱衣' : ''}</span>
                  ${won ? `<em class="cr-sc-cleared">${'★'.repeat(starsEarned)}${'☆'.repeat(3 - starsEarned)}</em>` : isNext ? '<em class="cr-sc-next-tag">当前目标</em>' : ''}
                </div>
                <div class="cr-sc-body">
                  <div class="cr-sc-meta-row">
                    <small>推荐 Lv.${s.recLv}</small>
                    <div class="cr-weak-row">${s.weak.map((w) => `<em style="--ec:${ELEM_META[w].color}">${crElemSvg(w)} ${w}</em>`).join('')}</div>
                  </div>
                  <strong>${s.name}</strong>
                  <div class="cr-unlock-pill">${crSvg(s.unlockVideo ? 'cinema' : 'heart', 12)}<span>${s.unlockNote}</span></div>
                  <div class="cr-sc-foot">
                    <div class="cr-sc-subbtns">
                      ${s.surrender && won ? `<button type="button" class="ctl" data-cr="open-surrender" data-val="${s.id}">♥ 臣服调教</button>` : s.unlockVideo && won ? `<button type="button" class="ctl" data-cr="replay-video" data-val="${s.id}">▶ 视频</button>` : `<span>+${s.rewardTickets}封信</span>`}
                    </div>
                    <button type="button" class="ctl gold" data-cr="start-stage" data-val="${s.id}" ${locked ? 'disabled' : ''}>${locked ? '🔒 未解锁' : won ? '再次讨伐' : '⚔ 立即出击'}</button>
                  </div>
                </div>
              </article>`
            }).join('')}
          </div>`}
        </div>
      </div>`
    }

    function renderBattle() {
      const b = battle
      const actor = b.allies[b.activeIdx] || b.allies[0]
      const focusedEnemy = b.enemy

      let climaxModal = ''
      if (b.phase === 'win' && victoryReport) {
        const vr = victoryReport
        const mvpId = vr.mvpSummary?.mvpHero?.id || vr.levelUps[0]?.hero?.id
        const needSummonNext = cs.squad.length < 3 && st.pool.tickets >= 1
        const hasNextStage = b.stage.id < STAGES.length && !b.stage.isAbyssTrial
        const hasUnlocks = !!(b.stage.surrender || vr.unlockedVideo || vr.unlockedOutfit || vr.giftedHero || vr.unlockedRelic)
        climaxModal = `<div class="cr-result-overlay is-win">
          <div class="cr-res-card is-compact-win">
            <div class="cr-res-head">
              <div class="cr-res-stars" aria-label="三星通关评价">${[1, 2, 3].map((n) => `<i class="${n <= (vr.stars || 3) ? 'on' : ''}">★</i>`).join('')}<span>${vr.roundsUsed || b.round} 回合凯旋</span></div>
              <h3>✦ 征服「${b.stage.name}」</h3>
              <div class="cr-res-pills">
                <span>团长 <b>Lv.${vr.newCmdLv}</b></span>
                <span>${crSvg("sparkle",13)} 契约信 <b>+${vr.tickets}</b></span>
                <span>${crSvg("heart",13)} 绯香 <b>+${vr.gainGifts}</b></span>
                <span>✦ 经验 <b>+${vr.gainXp}</b></span>
              </div>
            </div>
            <div class="cr-lvup-grid">
              ${vr.levelUps.map((u) => {
                const isMvp = u.hero.id === mvpId
                return `<div class="cr-lv-card ${u.leveled ? 'is-up' : ''} ${isMvp ? 'is-mvp' : ''}">
                  <img src="${artOf(u.hero.id, wearsStripInField(u.hero.id) || (isMvp && !!u.hero.stripArt))}" alt="${u.hero.name}" decoding="async">
                  <div>
                    <b>${isMvp ? '👑 ' : ''}${u.hero.name} ${u.leveled ? '<em>UP!</em>' : isMvp ? '<em>MVP</em>' : ''}</b>
                    <span>Lv.${u.beforeLv} → <b>Lv.${u.afterLv}</b></span>
                    ${isMvp ? `<button type="button" class="cr-mvp-link" data-cr="inspect-stripped" data-val="${u.hero.id}">♥ 闺房宠幸 →</button>` : `<small>战力精进</small>`}
                  </div>
                </div>`
              }).join('')}
            </div>
            ${hasUnlocks ? `<div class="cr-unlock-compact-list">
              ${b.stage.surrender ? `<div class="cr-unlock-banner is-tame">
                <img src="${artOf(b.stage.bossHeroId, true)}" alt="">
                <div><b>♥ 女皇臣服 · ${heroById(b.stage.bossHeroId)?.full}</b><p>战后专属双选调教已开启</p></div>
                <button type="button" class="ctl gold" data-cr="open-surrender" data-val="${b.stage.id}">♥ 调教</button>
              </div>` : ''}
              ${vr.unlockedVideo ? `<div class="cr-unlock-banner is-video">
                <img src="${artOf(vr.unlockedVideo.heroId, true)}" alt="">
                <div><b>🎬 新侍寝视频 · ${vr.unlockedVideo.title}</b><p>实机动态剧情已收录</p></div>
                <button type="button" class="ctl gold" data-cr="play-unlocked-video" data-val="${b.stage.id}">▶ 播放</button>
              </div>` : ''}
              ${vr.unlockedOutfit ? `<div class="cr-unlock-banner is-outfit">
                <img src="${asset(vr.unlockedOutfit.art)}" alt="">
                <div><b>👗 新褪衣 CG · ${vr.unlockedOutfit.title}</b><p>可常驻出战或全屏直触</p></div>
                <button type="button" class="ctl gold" data-cr="inspect-stripped" data-val="${vr.unlockedOutfit.heroId}">♥ 鉴赏</button>
              </div>` : ''}
              ${vr.giftedHero ? `<div class="cr-unlock-banner is-gift">
                <img src="${artOf(vr.giftedHero.id, true)}" alt="">
                <div><b>✦ 新伙伴入宫 · ${vr.giftedHero.rank} ${vr.giftedHero.full}</b><p>${vr.giftedHero.element}系${vr.giftedHero.role} · ${vr.giftedHero.personaTag}</p></div>
              </div>` : ''}
              ${vr.unlockedRelic ? `<div class="cr-unlock-banner is-relic">
                <div class="cr-relic-medal" aria-hidden="true">${vr.unlockedRelic.icon}</div>
                <div><b>💍 新秘饰 · ${vr.unlockedRelic.name}</b><p>${vr.unlockedRelic.short}</p></div>
              </div>` : ''}
            </div>` : ''}
            <div class="cr-res-btns">
              <button type="button" class="ctl" data-cr="tab" data-val="stages">返回选关</button>
              ${needSummonNext ? `<button type="button" class="ctl gold" data-cr="tab" data-val="gacha">✦ 召唤新宝贝 (${st.pool.tickets}封) →</button>` : b.stage.isAbyssTrial ? `<button type="button" class="ctl gold" data-cr="replay-stage-fast" data-val="${b.stage.id}">🔥 再次挑战</button>` : ''}
              ${hasNextStage ? `<button type="button" class="ctl ${needSummonNext ? '' : 'gold'}" data-cr="start-stage" data-val="${b.stage.id + 1}">⚔ 下一关 (${STAGES[b.stage.id].code}) →</button>` : ''}
            </div>
          </div>
        </div>`
      } else if (b.phase === 'lose') {
        climaxModal = `<div class="cr-result-overlay is-lose">
          <div class="cr-res-card is-compact-win">
            <div class="cr-res-head">
              <small>战损休整</small>
              <h3>小队暂时撤回寝宫</h3>
              <p>可前往「召唤 / 编队」补齐克制与治疗宝贝，避开敌方护羞部位后再战。</p>
            </div>
            <div class="cr-res-btns">
              <button type="button" class="ctl" data-cr="tab" data-val="stages">返回选关</button>
              <button type="button" class="ctl" data-cr="tab" data-val="squad">调整编队</button>
              <button type="button" class="ctl gold" data-cr="replay-stage-fast" data-val="${b.stage.id}">重新挑战</button>
            </div>
          </div>
        </div>`
      }

      const cutinOverlay = activeCutin
        ? `<div class="cr-cutin-overlay ${activeCutin.isDual ? 'is-dual-cutin' : ''}">
            <div class="cr-cutin-speedlines" aria-hidden="true"></div>
            <div class="cr-cutin-petals" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>
            <div class="cr-cutin-card ${activeCutin.isDual ? 'is-dual' : ''}">
              ${activeCutin.isDual && activeCutin.partnerHero
                ? `<div class="cr-dual-portraits">
                    <img src="${artOf(activeCutin.hero.id, true)}" alt="${activeCutin.hero.full}">
                    <img src="${artOf(activeCutin.partnerHero.id, true)}" alt="${activeCutin.partnerHero.full}">
                  </div>`
                : `<img src="${artOf(activeCutin.hero.id, true)}" alt="${activeCutin.hero.full}">`}
              <div class="cr-cutin-copy">
                <span>${activeCutin.isDual ? '💞 双姝合欢共振 · 双声线绝顶交织 💞' : `♥ 绯欲解放 · ${(VOICE_META[activeCutin.hero.voiceType] || VOICE_META[1]).label} ♥`}</span>
                <h2>${activeCutin.isDual ? activeCutin.skillName : `${activeCutin.hero.full} · ${activeCutin.skillName}`}</h2>
                <p>${activeCutin.line}</p>
              </div>
            </div>
          </div>`
        : ''

      const sistersForChain = b.allies.filter((a) => a.alive && a !== actor).sort((x, y) => y.atk - x.atk)
      const chainPartner = sistersForChain[0] || null
      const chargingEnemies = b.enemies.filter((e) => e.hp > 0 && !e.broken && e.intent?.key === 'heavy')
      const avQueue = buildActionTimeline(b)
      const dualPartner = findDualUltPartner(b)
      const ringCirc = 113.1
      const ringOff = (ringCirc * (1 - Math.min(100, Math.max(0, actor.lust)) / 100)).toFixed(1)
      const elemMeta = ELEM_META[actor.hero.element] || ELEM_META.火

      const introOverlay = battleIntro
        ? `<div class="cr-battle-intro ${battleIntro.isBoss ? 'is-boss-intro' : ''}" data-cr="skip-intro" role="status" aria-live="assertive">
            <div class="cr-bi-shutter is-top" aria-hidden="true"></div>
            <div class="cr-bi-shutter is-bot" aria-hidden="true"></div>
            <div class="cr-bi-banner">
              <div class="cr-bi-swords" aria-hidden="true">⚔</div>
              <small>${battleIntro.isAbyss ? '⚠️ 深渊强敌降临' : battleIntro.isBoss ? '⚠️ 首领女皇降临' : '⚔ 拔刀开战'}</small>
              <h2>${battleIntro.code} · ${battleIntro.name}</h2>
              <p>弱点 ${battleIntro.weak.map((w) => ELEM_META[w].icon + w).join(' ')} · 击溃防备揉捏脱衣</p>
            </div>
          </div>`
        : ''

      const parryOverlay = parryState && b.phase === 'play' ? renderParryHeart(parryState) : ''

      const comboBonusPct = (b.combo || 0) >= 2 ? Math.min(40, ((b.combo || 0) - 1) * 5) : 0
      const renderPreviewBadges = (pv) =>
        pv?.tags?.length
          ? `<span class="cr-sk-forecasts">${pv.tags
              .map((tg) => (typeof tg === 'string' ? `<i class="tone-rxn">${tg}</i>` : `<i class="tone-${tg.tone || 'shred'}">${tg.text}</i>`))
              .join('')}</span>`
          : ''
      const pvBasic = previewBattleMove(b, 'basic')
      const pvSkill = previewBattleMove(b, 'skill')
      const pvUlt = previewBattleMove(b, 'ult')
      const pvDual = dualPartner ? previewBattleMove(b, 'dualUlt') : null
      const inKnead = !!(b.kneadState?.active && b.phase === 'play')
      const kneadUltReady = !!(inKnead && b.kneadState.readyForUlt)
      const ultReadyNow = actor.lust >= 100 || kneadUltReady
      const isUrgentCoachCue = b.coachCue && b.coachCue.kind !== 'aim'
      const moaningIdx = !isUrgentCoachCue ? b.allies.findIndex((al) => al.alive && al.moan) : -1
      let speakerSlotIdx = b.activeIdx >= 0 && b.activeIdx < b.allies.length ? b.activeIdx : 0
      let speechTone = b.coachCue?.kind || 'aim'
      let speakerHero = actor.hero
      let speechText = actor.hero.coachLines?.aim || actor.hero.whisper
      if (isUrgentCoachCue) {
        const cueSlot = b.allies.findIndex((al) => al.id === b.coachCue.heroId && al.alive)
        if (cueSlot >= 0) speakerSlotIdx = cueSlot
        speakerHero = heroById(b.coachCue.heroId) || b.allies[speakerSlotIdx]?.hero || actor.hero
        speechText = b.coachCue.text
        speechTone = b.coachCue.kind
      } else if (moaningIdx >= 0) {
        speakerSlotIdx = moaningIdx
        speakerHero = b.allies[moaningIdx].hero
        speechText = b.allies[moaningIdx].moan
        speechTone = 'blush'
      } else if (b.coachCue?.kind === 'aim' && b.coachCue.heroId === actor.id && b.coachCue.text) {
        speechText = b.coachCue.text
      }
      const target=b.enemies[b.targetIdx]
      const pressure = b.stage.chapter>=2 || b.stage.isAbyssTrial
      const reaction = resolveElemReaction(target?.elemMark,actor.hero.element)
      const interrupt = [pvBasic,pvSkill,ultReadyNow?pvUlt:null].find(pv=>pv?.targets?.some(t=>t.willInterrupt))
      const tactic = moaningIdx < 0 && !inKnead && !isUrgentCoachCue && target && !target.broken && (
        interrupt ? '敌方正在蓄力，'+({basic:'普攻',skill:'战技',ult:'奥义'})[interrupt.actionKey]+'可破盾打断。' :
        chargingEnemies.length && actor.hero.role==='守护' ? '敌方蓄力，施放护盾可保护队友。' :
        pressure && reaction && actor.hero.skill.kind!=='heal' && actor.hero.skill.kind!=='shield' ?
          target.elemMark+'印记 × '+actor.hero.element+'战技，可触发「'+reaction.name+'」。' :
        pressure && !target.weak.includes(actor.hero.element) ? '护甲压制中。用'+target.weak.join('、')+'属性攻击，或换色引爆印记。' :
        b.round===1 && b.stage.id===1 ? '先用普攻积攒能量。留意敌人的蓄力，破盾可以打断它。' : '')
      if (tactic) {
        speechText = '战术提示 · ' + tactic
        speechTone = 'tactic'
      }
      const speechTailPct =
        b.allies.length <= 1 ? 50 : b.allies.length === 2 ? (speakerSlotIdx <= 0 ? 26 : 74) : speakerSlotIdx <= 0 ? 16.5 : speakerSlotIdx === 1 ? 50 : 83.5
      const speakerElemColor = (ELEM_META[speakerHero.element] || elemMeta).color

      return `<div class="cr-battle-screen ${battleIntro ? 'is-entering' : ''} ${inKnead ? 'is-knead-active' : ''}" style="--arena-bg:url('${asset(b.stage.bg)}');--act-c:${elemMeta.color}">
        <div class="cr-arena-backdrop" aria-hidden="true"></div>
        <div class="cr-arena-floor" aria-hidden="true"></div>
        <div class="cr-battle-sparks" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><i></i></div>
        ${b.lastCallout ? `<div class="cr-skill-callout tone-${b.lastCallout.tone || 'skill'}" aria-live="polite"><span>${b.lastCallout.actor}</span><b>${b.lastCallout.skill}</b></div>` : ''}
        ${b.lastAllyStrip && b.phase === 'play' ? `<div class="cr-strip-flash-banner" role="status" aria-live="polite">
          <img src="${artOf(b.lastAllyStrip.hero.id, true)}" alt="${b.lastAllyStrip.hero.full}" decoding="async">
          <div>
            <small>👗 战损破衣 · 羞耻微醺</small>
            <b>${b.lastAllyStrip.hero.full}</b>
            <p>${b.lastAllyStrip.line}</p>
          </div>
        </div>` : ''}

        <header class="cr-btop">
          <div class="cr-bstage-crest">
            <div class="cr-round-badge"><span>ROUND</span><b>${String(b.round).padStart(2, '0')}</b></div>
            <div class="cr-bstage-title">
              <strong>${b.stage.code} · ${b.stage.name}</strong>
              <div class="cr-bstage-tags">
                ${b.enemies.length > 1 ? `<span>${crSvg('target', 11)} <b>${focusedEnemy.name}</b></span>` : ''}
                ${b.abyssAffix && b.abyssAffix.key !== 'standard' ? `<em class="cr-affix-pill" title="${b.abyssAffix.desc}">${b.abyssAffix.icon}${b.abyssAffix.name}</em>` : ''}
                ${b.hardMode ? `<em class="cr-hard-pill" title="炼狱死斗压制生效：经验+50% · 催情绯香+1">🔥炼狱 Lv.${b.effectiveLv}</em>` : ''}
                ${chainPartner ? `<em class="cr-chain-hint">双飞：<b>${chainPartner.hero.name}</b></em>` : ''}
                ${chargingEnemies.length ? `<em class="cr-charge-alert">${chargingEnemies.some((e) => e.slot === 'leader') ? '⚠ 首领蓄力!' : '⚠ 高危蓄力!'}</em>` : ''}
              </div>
            </div>
          </div>

          <div class="cr-av-rail" aria-label="动态速度行动顺序队列">
            <small>行动序</small>
            ${avQueue.map((item) => {
              if (item.kind === 'ally') {
                return `<span class="cr-av-node is-ally ${item.isNow ? 'is-now' : ''} ${item.nextRound ? 'is-next-r' : ''}" title="${item.name}（速度 ${item.spd}）">
                  <img src="${artOf(item.id, item.strip)}" alt="${item.name}" decoding="async">
                  <i>${item.isNow ? '▶ ' + item.name : item.name}</i>
                </span>`
              }
              const foePic = item.bossHeroId ? artOf(item.bossHeroId, item.stripped) : item.enemyArt ? asset(item.enemyArt) : asset('form' + item.foeId + '.webp')
              return `<span class="cr-av-node is-foe ${item.broken ? 'is-stun' : ''} ${item.heavy ? 'is-heavy' : ''}" title="${item.name}${item.broken ? '（眩晕停动）' : ''}">
                <img src="${foePic}" alt="${item.name}" decoding="async">
                <i>${item.broken ? '眩晕' : item.heavy ? '蓄力!' : '敌'}</i>
              </span>`
            }).join('')}
          </div>

          <div class="cr-btools">
            <button type="button" class="cr-pill is-icon-only ${cs.liteFx ? 'is-lite-on' : ''}" data-cr="toggle-lite-fx" aria-pressed="${!!cs.liteFx}" title="顺滑模式：静默常驻背景呼吸动画，保留 60fps 技能特效"><span>🍃</span></button>
            <button type="button" class="cr-pill is-icon-only" onclick="window.G&&G.reviewConsole()" title="打开部门立项评审控制台">${crSvg('crown', 13)}</button>
            <button type="button" class="cr-pill ${autoMode ? 'on' : ''}" data-cr="toggle-auto" aria-pressed="${autoMode}">${crSvg('bolt', 13)}<span>${autoMode ? '自动中' : '自动'}</span></button>
            <button type="button" class="cr-pill ${speedMul > 1 ? 'on' : ''}" data-cr="toggle-fast" title="点击切换 1× / 2× / 3× 战斗倍速">${crSvg('fast', 13)}<span>${speedMul}×</span></button>
            <button type="button" class="cr-pill is-retreat" data-cr="tab" data-val="stages">${crSvg('retreat', 13)}<span>撤退</span></button>
          </div>
        </header>

        <div class="cr-stage-arena ${b.allies.length === 1 ? 'is-solo-ally' : b.allies.length === 2 ? 'is-duo-ally' : ''}">
          <div class="cr-ally-side count-${b.allies.length}">
            <div class="cr-squad-formation count-${b.allies.length}" role="group" aria-label="我方出战女伴">
              ${b.allies.map((a, idx) => {
                const useStrip = (cs.wearStrip.includes(a.id) || a.damaged || a.lust >= 90) && !!a.hero.stripArt
                if (!a.alive) return renderFallenAlly(a, idx, artOf(a.id, useStrip), prevAllyHpPct[a.id] > 0)
                const isAct = b.phase === 'play' && idx === b.activeIdx
                const hpW = Math.round((a.hp / a.maxHp) * 100)
                const prevAllyW = prevAllyHpPct[a.id] ?? hpW
                return `<div class="cr-ally-unit rank-${a.hero.rank.toLowerCase()} pos-${idx} ${isAct ? 'is-active' : 'is-waiting'} ${a.damaged ? 'is-blush' : ''} ${a.entangled > 0 ? 'is-entangled' : ''} ${a.jiggle ? 'is-jiggling' : ''} ${a.lust >= 100 ? 'is-lust-max' : ''}" style="--ec:${ELEM_META[a.hero.element].color};--stagger:${idx}">
                  <span class="cr-ground-ring" aria-hidden="true"></span>
                  ${isAct ? `<b class="cr-acting-flare">当前出招</b>` : ''}
                  <div class="cr-unit-art" data-cr="tease-ally" data-val="${idx}" title="轻触${a.hero.name}挑逗互动（${a.hero.personaTag}）">
                    <img src="${artOf(a.id, useStrip)}" alt="${a.hero.full}" decoding="async">
                    ${eyelids(useStrip ? a.hero.stripArt : 'asset' + a.id + '.webp') ? `<span class="cr-blink-canvas" data-blink-unit="ally-${idx}" data-blink-key="${useStrip ? a.hero.stripArt : 'asset' + a.id + '.webp'}" data-blink-fit="cover18" data-blink-mood="${a.entangled > 0 || a.lust >= 90 ? 'aroused' : 'idle'}" aria-hidden="true"><canvas hidden></canvas></span>` : ''}
                    <span class="cr-unit-elem"><i>${a.hero.rank}</i> ${a.hero.element}·${a.hero.role} <small>Lv.${a.lv}</small></span>
                    ${a.lust >= 100 ? `<em class="cr-blush-tag is-lust-burn">♥ 欲火满溢</em>` : a.damaged ? `<em class="cr-blush-tag">👗 褪衣觉醒</em>` : ''}
                    ${a.popup ? `<b class="cr-float-num ${a.popup.heal ? 'is-heal' : 'is-hurt'}">${a.popup.text}</b>` : ''}
                    <div class="cr-unit-bars">
                      <div class="cr-status-chips">
                        ${a.shield > 0 ? `<em class="is-shield">🛡圣盾${a.shieldTurns || 1}</em>` : ''}
                        ${a.atkBuff > 0 ? `<em class="is-buff">攻↑</em>` : ''}
                        ${a.entangled > 0 ? `<em class="is-lust-debuff">催情</em>` : ''}
                      </div>
                      <div class="cr-uname">
                        <b>${a.hero.name}</b>
                        <span>${a.hp}<i class="cr-hp-max">/${a.maxHp}</i>${a.shield ? ` +${a.shield}` : ''}</span>
                      </div>
                      <div class="cr-hbar">${prevAllyW > hpW ? `<b class="cr-hp-trail" style="width:${prevAllyW}%" data-to="${hpW}"></b>` : ''}<i style="width:${hpW}%"></i>${a.shield ? `<u style="width:${Math.min(100, Math.round((a.shield / a.maxHp) * 100))}%"></u>` : ''}</div>
                      <div class="cr-lbar"><i style="width:${a.lust}%"></i><span>绯欲 ${a.lust}%${a.lust >= 100 ? ' · MAX' : ''}</span></div>
                    </div>
                  </div>
                </div>`
              }).join('')}
            </div>

            <div class="cr-coach-banner is-card-speech tone-${speechTone}" style="--tail-x:${speechTailPct}%;--sp-c:${speakerElemColor}" role="status" aria-live="polite">
              <i class="cr-speech-tail" aria-hidden="true"></i>
              <p>${speechText}</p>
              <button type="button" class="cr-cb-voice" data-cr="replay-coach-voice" data-val="${speakerHero.id}" title="播放${speakerHero.name}语音">${crSvg("voice",16)}</button>
            </div>
          </div>

          <div class="cr-clash-divider">
            ${(b.combo || 0) >= 2 ? `<div class="cr-combo-badge ${(b.combo || 0) >= 6 ? 'is-fever' : ''}" aria-live="polite"><b>${b.combo} HIT</b><small>+${comboBonusPct}%</small></div>` : ''}
            <span aria-hidden="true">${crSvg('swords', 22)}</span>
            <i aria-hidden="true">VS</i>
          </div>

          <div class="cr-enemy-zone ${b.enemies.length > 1 ? 'is-multi' : 'is-single'} ${b.enemies.some((e) => e.hasPartStrip) ? 'has-strip-boss' : ''}" role="group" aria-label="敌方目标阵线">
            ${b.enemies.map((foe, eIdx) => {
              const isTargeted = eIdx === b.targetIdx && foe.hp > 0
              const dead = foe.hp <= 0
              const hpPct = Math.max(0, Math.min(100, Math.round((foe.hp / foe.maxHp) * 100)))
              const prevFoePct = prevEnemyHpPct[eIdx] ?? hpPct
              const bossStripped = foe.bossHero && (foe.stripped || (!foe.hasPartStrip && (foe.broken || hpPct <= 55)))
              const isHeavyCharge = !dead && !foe.broken && foe.intent?.key === 'heavy'
              const isSeduceCharge = !dead && !foe.broken && foe.intent?.key === 'seduce'
              const isCovered = !dead && hasActiveVanguardCover(b, foe)
              const shieldW = foe.foeShield > 0 ? Math.min(100, Math.round((foe.foeShield / foe.maxHp) * 100)) : 0
              const fTrait = foe.trait || FOE_TRAITS.aphro
              const pipsHtml = Array.from({ length: foe.maxToughness }, (_, pi) => `<i class="${!foe.broken && pi < foe.toughness ? 'on' : 'off'}">◆</i>`).join('')
              const isAoeIntent = !!(foe.intent?.aoe || (foe.enraged && foe.intent?.key === 'heavy'))
              const wScale = (foe.weakened || 0) > 0 ? (foe.intent?.aoe ? 0.6 : 0.7) : 1.0
              const afScale = b.abyssAffix?.key === 'bare_vow' ? 1.22 : 1.0
              const estHit = !dead && foe.intent ? Math.max(12, Math.round(foe.atk * foe.intent.mult * wScale * afScale)) : 0
              const intentShort = foe.intent?.label?.split('（')[0] || '猛袭'
              const intentHtml = foe.broken
                ? '💫 破防羞软'
                : isHeavyCharge
                  ? `⚠ 蓄力 · ${intentShort} <b>~${estHit}</b>`
                  : isSeduceCharge
                    ? `♥ 魅惑榨取 <b>~${estHit}</b>`
                    : `⚔ ${intentShort} <b>~${estHit}</b>`

              const hasPartStrip = !!foe.hasPartStrip
              const clothedSrc = foe.bossHero ? artOf(foe.bossHero.id, false) : asset(foe.enemyArt || 'form' + foe.foeId + '.webp')
              const strippedCnt = hasPartStrip ? STRIP_PARTS.filter((p) => foe.strippedParts?.[p.key]).length : 0
              const isKneadingThis = !!(inKnead && b.kneadState.enemyIdx === eIdx && !dead)
              const guardVal = Math.max(0, Math.min(100, Math.round(foe.guard ?? 100)))
              const guardStatus = strippedCnt >= 3
                ? '♥ 衣衫全褪'
                : isKneadingThis
                  ? b.kneadState.readyForUlt
                    ? `♥ 快点【3 大招】脱下${b.kneadState.garment}`
                    : `🖐 滑动揉进 ≤25% 脱衣`
                  : `⏳ ${foe.guardTurnsLeft}回合防反穿衣 · 已脱 ${strippedCnt}/3`

              return `<div class="cr-enemy-card ${foe.slot === 'leader' ? 'is-leader' : 'is-vanguard'} ${hasPartStrip ? 'has-part-strip' : ''} trait-card-${fTrait.key} ${isTargeted ? 'is-targeted' : ''} ${foe.broken ? 'is-broken' : ''} ${foe.enraged && !dead ? 'is-enraged' : ''} ${isHeavyCharge ? 'is-charging-heavy' : ''} ${isSeduceCharge ? 'is-charging-seduce' : ''} ${foe.attacked && !dead ? 'is-foe-attacking' : ''} ${bossStripped ? 'is-boss-stripped' : ''} ${foe.popup ? 'is-hit-react' : ''} ${dead ? 'is-dead' : ''}" style="--foe-aura:${fTrait.aura};--stagger:${eIdx}" data-cr="target-enemy" data-val="${eIdx}" data-eidx="${eIdx}" role="button" tabindex="${dead ? -1 : 0}" aria-pressed="${isTargeted}" aria-label="锁定目标 ${foe.name}">
                <div class="cr-boss-hud">
                  <div class="cr-bh-top">
                    <strong><i class="${isTargeted ? 'is-lock' : ''}">${isTargeted ? '集火锁定' : foe.roleTag}</i> ${foe.enraged && !dead ? '<b class="cr-p2-tag">二阶</b> ' : ''}${foe.name}</strong>
                    <span>${dead ? '已征服' : `${hpPct}%`}</span>
                  </div>
                  <div class="cr-boss-hp">${prevFoePct > hpPct ? `<b class="cr-hp-trail" style="width:${prevFoePct}%" data-to="${hpPct}"></b>` : ''}<i style="width:${hpPct}%"></i>${shieldW > 0 ? `<u style="width:${shieldW}%"></u>` : ''}<em>${dead ? '0' : foe.hp}${foe.foeShield > 0 ? ` +${foe.foeShield}` : ''} / ${foe.maxHp}</em></div>
                  ${hasPartStrip && !dead ? `<div class="cr-guard-meter ${guardVal <= 25 ? 'is-sweet' : guardVal <= 48 ? 'is-knead' : ''}">
                    <div class="cr-gm-head">
                      <span>♥ 防备心 <b class="cr-guard-val">${guardVal}%</b> <i>(≤25%可脱衣)</i></span>
                      <em class="cr-guard-turn-tip">${guardStatus}</em>
                    </div>
                    <div class="cr-gm-track">
                      <u class="cr-gm-sweet-zone" title="0~25% 顺从褪衣区间"></u>
                      <i class="cr-guard-fill" style="width:${guardVal}%"></i>
                    </div>
                  </div>` : ''}
                  <div class="cr-boss-sub">
                    <div class="cr-tough-chips">
                      <span class="cr-shield-pips">${dead ? '已破灭' : foe.broken ? '✦ BREAK!' : pipsHtml}</span>
                      ${foe.weak.map((w) => `<em style="--ec:${ELEM_META[w].color}">${w}</em>`).join('')}
                      ${isCovered ? '<b class="cr-foe-cover-chip">🛡前排掩护</b>' : ''}
                      ${foe.elemMark && !dead ? `<b class="cr-elem-mark" style="--mc:${(ELEM_META[foe.elemMark] || ELEM_META.火).color}">印·${foe.elemMark}</b>` : ''}
                    </div>
                    ${!dead ? `<span class="cr-intent-tag ${isHeavyCharge ? 'is-danger' : isSeduceCharge ? 'is-seduce' : ''}">${intentHtml}</span>` : ''}
                  </div>
                </div>
                <div class="cr-foe-stage ${isKneadingThis ? 'is-rubbing-stage' : ''}" data-knead-stage="${isKneadingThis ? '1' : '0'}">
                  <span class="cr-foe-rune-floor" aria-hidden="true"></span>
                  ${hasPartStrip ? `<div class="cr-doll-echo" aria-hidden="true"><img src="${clothedSrc}" alt="" decoding="async"></div>` : ''}
                  ${hasPartStrip ? `<div class="cr-layered-strip-doll ${foe.bossHero ? '' : 'is-halfbody'} ${strippedCnt > 0 ? 'has-peeled' : ''}" style="--doll-ar:${foe.bossHero ? '540 / 1216' : '480 / 644'}">
                    <img class="cr-doll-under" src="${asset(foe.stripPoseArt)}" alt="${foe.name}褪衣态" decoding="async">
                    <img class="cr-doll-garment part-head ${foe.strippedParts?.chest || strippedCnt >= 3 ? 'is-peeled' : ''}" src="${clothedSrc}" alt="" aria-hidden="true" decoding="async">
                    ${STRIP_PARTS.map((p) => {
                      const peeled = !!foe.strippedParts?.[p.key]
                      const peelingNow = b.justStrippedPart?.enemyIdx === eIdx && b.justStrippedPart?.part === p.key
                      const redressingNow = b.justRedressedPart?.enemyIdx === eIdx && b.justRedressedPart?.part === p.key
                      return `<img class="cr-doll-garment part-${p.key} ${peeled ? 'is-peeled' : ''} ${peelingNow ? 'is-peeling-now' : ''} ${redressingNow ? 'is-redressing-now' : ''}" src="${clothedSrc}" alt="" aria-hidden="true" decoding="async">`
                    }).join('')}
                    ${!dead ? `<span class="cr-blink-canvas is-boss-blink" data-blink-unit="boss-${eIdx}" data-blink-key="${foe.strippedParts?.chest || strippedCnt >= 3 ? foe.stripPoseArt : foe.bossHero ? 'asset' + foe.bossHero.id + '.webp' : foe.enemyArt}" data-blink-fit="fill" data-blink-mood="${isKneadingThis || strippedCnt > 0 ? 'shy' : 'idle'}" aria-hidden="true"><canvas hidden></canvas></span>` : ''}
                    ${!dead && !isKneadingThis ? `<div class="cr-doll-body-zones" aria-hidden="true">
                      ${STRIP_PARTS.map((p) => {
                        const peeled = !!foe.strippedParts?.[p.key]
                        const gName = foe.garmentNames?.[p.key] || p.label
                        return `<button type="button" tabindex="-1" class="cr-doll-body-zone zone-${p.key}" data-cr="select-part" data-val="${eIdx}:${p.key}" ${peeled ? 'disabled' : ''} title="${peeled ? `【${gName}】已褪去` : `点击身体部位瞄准【${gName}】`}"></button>`
                      }).join('')}
                    </div>
                    <div class="cr-part-hotspots is-body-anchored" role="group" aria-label="点击选择针对攻击部位">
                      ${STRIP_PARTS.map((p) => {
                        const peeled = !!foe.strippedParts?.[p.key]
                        const guarded = !peeled && foe.guardedPart === p.key
                        const locked = !peeled && isTargeted && (foe.activePart || 'chest') === p.key
                        const gName = foe.garmentNames?.[p.key] || p.label
                        return `<button type="button" class="cr-part-hotspot pos-${p.key} ${peeled ? 'is-peeled' : guarded ? 'is-guarded' : locked ? 'is-locked' : ''}" data-cr="select-part" data-val="${eIdx}:${p.key}" ${peeled ? 'disabled' : ''} title="${peeled ? `【${gName}】已褪去` : guarded ? `她正护羞遮挡【${gName}】，强攻会遭羞怒反攻穿回衣服！` : `点击瞄准【${gName}】削减防备心`}">
                          <i>${peeled ? '♥' : guarded ? '🙈' : locked ? '🎯' : '👙'}</i>
                          <span>${peeled ? `${p.label}已褪` : guarded ? `${p.label}·护羞` : locked ? `锁定${p.label}` : `攻${p.label}`}</span>
                        </button>`
                      }).join('')}
                    </div>` : ''}
                  </div>` : foe.bossHero ? `<div class="cr-corrupt-queen ${bossStripped ? 'is-stripped' : ''}">
                    <img src="${artOf(foe.bossHero.id, bossStripped)}" alt="${foe.bossHero.full}" decoding="async">
                    ${bossStripped && !dead ? '<em class="cr-boss-blush-tag">破防褪衣</em>' : ''}
                  </div>` : foe.enemyArt ? `<div class="cr-foe-battler trait-${fTrait.key}">
                    <img src="${asset(foe.enemyArt)}" alt="${foe.name}" decoding="async">
                    <span class="cr-foe-aura-ring" aria-hidden="true"></span>
                  </div>` : `<div class="cr-monster-sprite" style="--foe:url('${asset('foe' + foe.foeId + '.webp')}')"></div>`}

                  ${isKneadingThis ? `<div class="cr-knead-overlay part-${b.kneadState.part} ${b.kneadState.readyForUlt ? 'is-sweet-ready' : ''}">
                    <div class="cr-knead-ring">
                      <i>${b.kneadState.readyForUlt ? '♥' : '🖐'}</i>
                      <strong class="cr-knead-headline">${b.kneadState.readyForUlt ? `【${b.kneadState.garment}】已揉松！` : `按住或来回滑动揉捏【${b.kneadState.garment}】`}</strong>
                      <span class="cr-knead-sub">防备心 <b class="cr-knead-guard-num">${guardVal}%</b> ${b.kneadState.readyForUlt ? '· 已进 ≤25% 顺从褪衣区间！' : '→ 滑进 ≤25% 即可接大招脱衣'}</span>
                    </div>
                    <div class="cr-knead-actions">
                      <button type="button" class="cr-knead-tap-btn ${b.kneadState.readyForUlt ? 'is-hidden' : ''}" data-cr="knead-tap">🖐 揉捏挑逗 (-10%防备)</button>
                      <button type="button" class="ctl gold cr-knead-ult-btn ${b.kneadState.readyForUlt ? '' : 'is-hidden'}" data-cr="move" data-val="ult">👗 释放绝顶大招 · 缓慢脱下【${b.kneadState.garment}】！</button>
                    </div>
                  </div>` : ''}

                  ${dead ? '<div class="cr-dead-seal" aria-hidden="true"><span>✦ 已征服 · TAMED ✦</span></div>' : ''}
                  ${foe.moan && !dead ? `<div class="cr-moan-bubble is-boss-moan">${foe.moan}</div>` : ''}
                  ${foe.popup ? `<b class="cr-float-num is-enemy-hit ${foe.popup.crit ? 'is-crit' : ''}">${foe.popup.text}</b>` : ''}
                </div>
              </div>`
            }).join('')}
          </div>
        </div>

        <footer class="cr-command-dock is-onehand-dock">
          <div class="cr-onehand-row">
            <div class="cr-cmd-actor">
              <div class="cr-actor-avatar" style="--ec:${elemMeta.color}">
                <img src="${artOf(actor.id, (actor.damaged || cs.wearStrip.includes(actor.id)) && !!actor.hero.stripArt)}" alt="${actor.hero.name}" decoding="async">
                <i>${actor.hero.element}</i>
              </div>
              <div class="cr-sp-row">
                <strong>${actor.hero.full}</strong>
                <small class="cr-actor-persona">${actor.hero.personaTag}</small>
                <span class="cr-sp-gems" title="普攻恢复 1 点战技点，战技消耗 1 点"><b>SP</b>${Array.from({ length: b.maxSp }, (_, i) => `<i class="${i < b.sp ? 'on' : ''}">✦</i>`).join('')}<em>${b.sp}/${b.maxSp}</em></span>
              </div>
            </div>

            <div class="cr-skill-cards ${dualPartner ? 'has-dual' : ''}" role="group" aria-label="单手出招指令">
              <button type="button" class="cr-sk-btn is-basic" data-cr="move" data-val="basic" ${b.phase !== 'play' || activeCutin || inKnead ? 'disabled' : ''} title="${actor.hero.basic.desc}">
                <span class="cr-sk-icon"><i>${crSvg('swords', 19)}</i><kbd>1</kbd></span>
                <div class="cr-sk-body">
                  <div class="cr-sk-top"><b>${actor.hero.basic.name}</b>${renderPreviewBadges(pvBasic)}<em class="is-sp-gain">+1✦</em></div>
                  <small>削减防备 · 绯欲 +28%</small>
                </div>
              </button>

              <button type="button" class="cr-sk-btn is-skill" data-cr="move" data-val="skill" ${b.phase !== 'play' || b.sp < 1 || activeCutin || inKnead ? 'disabled' : ''} title="${actor.hero.skill.desc}">
                <span class="cr-sk-icon"><i>${crSvg(actor.hero.skill.kind === 'heal' ? 'droplet' : actor.hero.skill.kind === 'shield' ? 'shield' : 'sparkle', 19)}</i><kbd>2</kbd></span>
                <div class="cr-sk-body">
                  <div class="cr-sk-top"><b>${actor.hero.skill.name}</b>${renderPreviewBadges(pvSkill)}<em class="is-sp-cost">-1✦</em></div>
                  <small>${actor.hero.skill.kind === 'heal' ? '全队回血 · 净化增益' : actor.hero.skill.kind === 'shield' ? '全队护盾 · 防反击穿衣' : actor.hero.skill.ignoreWeak ? '无视弱点 · 强破 2 盾' : actor.hero.skill.aoe ? '横扫敌阵 · 击溃防备' : actor.hero.skill.drain ? '汲取生命 · 击溃防备' : '重创弱点 · 大幅降防备'}</small>
                </div>
              </button>

              <button type="button" class="cr-sk-btn is-ult ${ultReadyNow ? 'is-ready' : ''} ${kneadUltReady ? 'is-strip-finisher' : ''}" data-cr="move" data-val="ult" ${b.phase !== 'play' || !ultReadyNow || activeCutin ? 'disabled' : ''} title="${actor.hero.ult.desc}">
                <span class="cr-sk-icon is-ult-icon">
                  <svg class="cr-ult-ring ${ultReadyNow ? 'is-full' : ''}" width="42" height="42" viewBox="0 0 42 42" aria-hidden="true">
                    <circle cx="21" cy="21" r="18" fill="none" stroke="#ffffff26" stroke-width="3.4"/>
                    <circle cx="21" cy="21" r="18" fill="none" stroke="${ultReadyNow ? '#ffe494' : '#ff6a9e'}" stroke-width="3.6" stroke-dasharray="${ringCirc}" stroke-dashoffset="${kneadUltReady ? '0.0' : ringOff}" transform="rotate(-90 21 21)"/>
                  </svg>
                  <i>${crSvg('heart', 18)}</i>
                  <kbd>3</kbd>
                </span>
                <div class="cr-sk-body">
                  <div class="cr-sk-top"><b>${kneadUltReady ? `👗 脱下${b.kneadState.garment} · ${actor.hero.ult.name}` : actor.hero.ult.name}</b>${renderPreviewBadges(pvUlt)}<em>${kneadUltReady ? '立即脱衣!' : ultReadyNow ? '奥义就绪' : `${actor.lust}%`}</em></div>
                  <small>${kneadUltReady ? `缓慢剥落【${b.kneadState.garment}】！` : actor.hero.ult.kind === 'ult-hybrid' ? '全屏奥义 · 爆发+回血护盾' : actor.hero.ult.aoe ? '全屏褪衣奥义 · 席卷全体' : '全屏褪衣奥义 · 毁灭爆发'}</small>
                </div>
              </button>

              ${dualPartner ? `<button type="button" class="cr-sk-btn is-dual-ult is-ready" data-cr="move" data-val="dualUlt" ${b.phase !== 'play' || activeCutin ? 'disabled' : ''} title="双人同时满 100% 绯欲触发同屏交叠褪衣合击！">
                <span class="cr-sk-icon is-dual-icon"><i>${crSvg('heart', 19)}</i><kbd>4</kbd></span>
                <div class="cr-sk-body">
                  <div class="cr-sk-top"><b>双姝合欢 · ${actor.hero.name}×${dualPartner.hero.name}</b>${renderPreviewBadges(pvDual)}<em>合欢极乐</em></div>
                  <small>双人爆衣 · 破 4 盾 + 全队回血</small>
                </div>
              </button>` : ''}
            </div>
          </div>
        </footer>

        ${parryOverlay}
        ${introOverlay}
        ${cutinOverlay}
        ${climaxModal}
      </div>`
    }

    function renderSquad() {
      syncUnlockedRelics(st, cs)
      const owned = new Set(allOwnedIds(st, cs))
      const inSquad = new Set(cs.squad)
      const nextStg = STAGES.find((s) => !cs.cleared.includes(s.id)) || STAGES[STAGES.length - 1]
      const nextWeakSet = new Set(nextStg.weak || [])
      const counterDiag = squadCounterStats(cs.squad, nextStg)
      const sqRes = squadResonances(cs.squad)
      const list = ROSTER.filter((h) => owned.has(h.id) && (roleFilter === 'all' || h.role === roleFilter))
      const posLabels = ['① 先锋领队', '② 连携中坚', '③ 压阵支援']
      return `<div class="cr-hub is-clean-squad">
        <div class="cr-squad-showcase is-party-stage">
          <div class="cr-sq-header">
            <div class="cr-sq-title-row">
              <h3>出战编队 <b>战力 ${squadPower()}</b></h3>
              <span class="cr-sq-target-pill">${crSvg('target')} ${nextStg.code} 弱点 ${nextStg.weak.join(' · ')}　<b>${counterDiag.count} 人克制</b></span>
              <span class="ec-build-note">${cs.squad.length<3?'可补入 '+(3-cs.squad.length)+' 名伙伴':!cs.squad.some(id=>['治愈','守护'].includes(heroById(id).role))?'建议带一位守护或治愈':counterDiag.count===0?'尝试换入弱点属性伙伴':'轮换属性可引爆印记'}</span>
              ${sqRes.list.map((r) => `<span class="cr-res-badge" title="${r.desc}"><b>${r.icon} ${r.name}</b></span>`).join('')}
            </div>
            <div class="cr-sq-actions">
              <button type="button" class="ctl" data-cr="auto-squad">✦ 按弱点配队</button>
              <button type="button" class="ctl gold" data-cr="tab" data-val="stages">前往讨伐 →</button>
            </div>
          </div>

          <div class="cr-sq-slots is-genshin-party">
            ${[0, 1, 2].map((i) => {
              const id = cs.squad[i]
              if (!id) {
                const canPickBelow = owned.size > cs.squad.length
                return `<button type="button" class="cr-party-empty" data-cr="${canPickBelow ? 'auto-squad' : 'tab'}" data-val="${canPickBelow ? '' : 'gacha'}">
                  <span class="cr-pe-ring" aria-hidden="true"></span>
                  <i>+</i>
                  <strong>${posLabels[i]} · 待上阵</strong>
                  <small>${canPickBelow ? '点击下方角色卡或点此一键补齐编队' : st.pool.tickets >= 1 ? `持有 ${st.pool.tickets} 封契约信 · 点击前往召唤新姐妹` : '推进主线获取契约信召唤新姐妹'}</small>
                </button>`
              }
              const h = heroById(id)
              const lv = heroLevel(st, cs, id)
              const rel = heroRelic(st, cs, id)
              const stObj = levelStats(h, lv, rel)
              const countersNext = nextWeakSet.has(h.element)
              const mate=cs.squad.map(heroById).find(a=>a && a.element!==h.element)
              const rx=mate && resolveElemReaction(mate.element,h.element)
              const technique=({heal:'全队治疗',shield:'全队护盾',aoe:'攻击全体',break:'集中破盾',single:'单体强攻'})[h.skill.kind] || '战技'
              const plan=rx ? `${mate.name}普攻挂${mate.element}印，${h.name}用${['heal','shield'].includes(h.skill.kind)?'奥义':'战技'}引爆。` :
                (countersNext ? '命中弱点削弱护盾，打断敌人蓄力。' : '搭配异属性伙伴，交替出手触发反应。')
              const em = ELEM_META[h.element] || ELEM_META.火
              return `<div class="cr-slot-pillar is-standing-pillar rank-${h.rank.toLowerCase()}" style="--ec:${em.color}">
                <div class="cr-sp-pic" role="button" tabindex="0" data-cr="inspect-hero" data-val="${h.id}" title="进入${h.full}闺房侍寝">
                  <img src="${artOf(id, wearsStripInField(id))}" alt="${h.full}" decoding="async">
                  <span class="cr-sp-aura" aria-hidden="true"></span>
                  ${countersNext ? `<em class="cr-counter-badge">✦ 克制</em>` : ''}
                  <span class="cr-sp-pos">${posLabels[i]}</span>
                </div>
                <div class="cr-sp-meta">
                  <div class="cr-sp-head">
                    <strong><i>${h.rank}</i> ${h.full} <em>Lv.${lv}</em></strong>
                    ${cs.squad.length > 1 ? `<button type="button" class="cr-sp-remove" data-cr="toggle-squad" data-val="${h.id}" title="将${h.name}移出编队">下阵</button>` : ''}
                  </div>
                  <span class="cr-persona-chip">${h.personaTag}</span>
                  <span class="cr-sp-stats">${em.icon}${h.element}·${h.role} · 攻 <b>${stObj.atk}</b> · 血 <b>${stObj.maxHp}</b> · 速 <b>${stObj.spd}</b></span>
                  <button type="button" class="cr-relic-slot ${rel ? 'is-equipped' : ''}" data-cr="open-relic-picker" data-val="${h.id}" title="${rel ? rel.desc : '点击打开情趣秘饰衣匣自由挑选'}">
                    <div>
                      <b>${rel ? `${rel.icon} ${rel.name}` : `💍 佩戴秘饰 (${cs.relics.length}/${CRUSADE_RELICS.length})`}</b>
                      <small>${rel ? rel.short : '点击挑选情趣信物'}</small>
                    </div>
                    <span class="cr-relic-cycle">${rel ? '更换' : '挑选'}</span>
                  </button>
                  <div class="ec-pair">
                    <b>${rx ? `${mate.element} × ${h.element}　${rx.name}` : h.skill.name+' · '+technique}</b>
                    <p>${plan}</p>
                    ${rx ? `<small>${rx.desc}</small>` : ''}
                  </div>
                  <div class="cr-sp-btns">
                    <button type="button" class="ctl" data-cr="train-up" data-val="${h.id}" ${st.pool.tickets < 1 ? 'disabled' : ''} title="消耗 1 封契约信特训直升 1 级">⚡ 升级 (1信)</button>
                    <button type="button" class="ctl" data-cr="inspect-hero" data-val="${h.id}">♥ 侍寝</button>
                  </div>
                </div>
              </div>`
            }).join('')}
          </div>
        </div>

        <div class="cr-squad-roster-dock">
          <div class="cr-filter-bar">
            ${[['all', 'sparkle', `全部 (${owned.size})`], ['强袭', 'flame', '强袭'], ['破盾', 'bolt', '破盾'], ['守护', 'shield', '守护'], ['治愈', 'droplet', '治愈']].map(([k, ic, label]) =>
              `<button type="button" class="${roleFilter === k ? 'on' : ''}" data-cr="filter" data-val="${k}">${crSvg(ic, 13)}<span>${label}</span></button>`).join('')}
          </div>

          <div class="cr-roster-cards is-compact-roster">
            ${list.map((h) => {
              const on = inSquad.has(h.id)
              const lv = heroLevel(st, cs, h.id)
              const stObj = levelStats(h, lv)
              const countersNext = nextWeakSet.has(h.element)
              return `<button type="button" class="cr-rcard ${on ? 'in-squad' : ''}" data-cr="toggle-squad" data-val="${h.id}">
                <img src="${artOf(h.id, wearsStripInField(h.id))}" alt="${h.name}" loading="lazy" decoding="async">
                <div class="cr-rc-info">
                  <strong>${h.rank}·${h.name} <small>Lv.${lv}</small></strong>
                  <span>${ELEM_META[h.element].icon}${h.element}·${h.role} ${countersNext ? '<em class="cr-counter-chip">克制</em>' : `· ${stObj.power}`}</span>
                  <small class="cr-rc-persona">${h.personaTag}</small>
                </div>
                <i class="cr-rc-tag">${on ? '✓' : '上阵'}</i>
              </button>`
            }).join('')}
          </div>
        </div>
      </div>`
    }

    function renderGachaCeremonyModal() {
      if (!gachaCeremony) return ''
      if (gachaCeremony.phase === 'meteor') {
        const isUr = gachaCeremony.bestRank === 'UR'
        return `<div class="cr-gacha-ceremony ${isUr ? 'is-ur-meteor' : 'is-ssr-meteor'}" role="dialog" aria-label="星夜召唤仪式演出中">
          <div class="cr-gc-rings"><i></i><i></i><i></i></div>
          <div class="cr-gc-meteors"><span></span><span></span><span></span><span></span></div>
          <div class="cr-gc-center">
            <small>${isUr ? '✦ CRIMSON ECLIPSE · UR 女皇金光降临 ✦' : '✦ STARLIGHT PACT · 绯月星轨共鸣 ✦'}</small>
            <h2>${isUr ? '深渊绯月 · 女皇缔约降临！' : '星夜罗盘 · 群芳契约开启！'}</h2>
            <button type="button" class="ctl" data-cr="skip-ceremony">跳过演出 »</button>
          </div>
        </div>`
      }
      if (gachaCeremony.phase === 'spotlight' && gachaCeremony.spotlightHero) {
        const h = gachaCeremony.spotlightHero
        const useStrip = gachaCeremony.showStrip && !!h.stripArt
        return `<div class="cr-gacha-spotlight rank-${h.rank.toLowerCase()}" role="dialog" aria-label="${h.full}降临特写">
          <div class="cr-gs-card">
            <div class="cr-gs-art">
              <img src="${artOf(h.id, useStrip)}" alt="${h.full}">
              ${h.stripArt ? `<button type="button" class="cr-pose-btn" data-cr="spotlight-strip">${useStrip ? '✦ 盛装形态' : '♥ 预览闺房形态'}</button>` : ''}
            </div>
            <div class="cr-gs-copy">
              <span>✦ ${h.rank} · ${ELEM_META[h.element].icon}${h.element}系${h.role} · ${h.personaTag} ✦</span>
              <h2>${h.full} <small>${h.job}</small></h2>
              <p class="cr-gs-persona-bio">${h.personaBio}</p>
              <blockquote>${useStrip ? h.boudoirLine : h.whisper}</blockquote>
              <div class="cr-ph-btns">
                <button type="button" class="ctl gold" data-cr="close-ceremony">♥ 查看召唤结果</button>
                <button type="button" class="ctl" data-cr="inspect-hero" data-val="${h.id}">直入闺房互动 →</button>
              </div>
            </div>
          </div>
        </div>`
      }
      return ''
    }

    function renderGacha() {
      const owned = allOwnedIds(st, cs)
      const ownedSet = new Set(owned)
      const urLeft = Math.max(1, RATES.urLimit - cs.noUR)
      const pityPct = Math.min(100, Math.round(((RATES.urLimit - urLeft) / RATES.urLimit) * 100))
      const featuredPool = ROSTER.filter((h) => h.rank !== 'UR')
      const featuredSsrs = [1, 2, 3, 12].map((id) => heroById(id)).filter(Boolean)
      return `<div class="cr-hub is-clean-gacha ${showPoolPreview ? 'has-pool-open' : 'is-wish-fullscreen'}">
        <div class="cr-gacha-stage is-genshin-wish">
          <div class="cr-ur-showcase is-wish-accordion" aria-label="四大UR女皇祈愿立绘海报">
            ${[4, 9, 10, 11].map((id) => {
              const h = heroById(id)
              const em = ELEM_META[h.element] || ELEM_META.火
              return `<div class="cr-ur-pillar" style="--ec:${em.color}" role="button" tabindex="0" data-cr="inspect-hero" data-val="${id}" aria-label="鉴赏 UR ${h.full}">
                <img src="${artOf(id, wearsStripInField(id))}" alt="${h.name}" decoding="async">
                <em>UR · ${em.icon}</em>
                <span>
                  <i>${crElemSvg(h.element)} ${h.element} · ${h.role}</i>
                  <b>${h.full}</b>
                  <small>${h.personaTag}</small>
                  <q class="cr-ur-hover-quote">${h.whisper}</q>
                </span>
              </div>`
            }).join('')}
          </div>
          <div class="cr-gacha-panel is-wish-altar">
            <div class="cr-wish-head">
              <div class="cr-gp-top">
                <span class="cr-wish-ribbon">✦ 常驻契约</span>
                <button type="button" class="cr-pill" data-cr="toggle-pool-preview" aria-expanded="${showPoolPreview}">卡池一览 ${showPoolPreview ? '▴' : '▾'}</button>
              </div>
              <h3>绯月星坛</h3>
              <p>每十抽至少一位 <b>SSR 或 UR</b>　<button class="ec-rules" data-cr="rates">概率说明 ${crSvg('sparkle',12)}</button></p>
            </div>

            ${pullResults ? `<div class="cr-pull-results">
              <h4>${pullResults.trial ? '试抽预览（不耗信 · 点击卡牌直入闺房鉴赏）' : '✦ 缔约结果（点击卡牌直入闺房互动）'}</h4>
              <div class="cr-pull-grid">
                ${pullResults.list.map(({ hero, isNew }, idx) => `<button type="button" class="cr-pcard rank-${hero.rank.toLowerCase()}" style="--i:${idx}" data-cr="inspect-hero" data-val="${hero.id}">
                  <img src="${artOf(hero.id)}" alt="${hero.name}" decoding="async">
                  <i>${hero.rank}</i>
                  ${isNew ? '<em>NEW</em>' : '<small>经验+50</small>'}
                  <b>${hero.element}·${hero.name}</b>
                </button>`).join('')}
              </div>
            </div>` : `<div class="cr-wish-ssr-showcase" aria-label="当期精选SSR女伴">
              <div class="cr-wss-head">
                <span>♥ 当期精选盛装 SSR（点击预览声线与褪衣 CG）</span>
                <em>+4 SSR · 8 SR</em>
              </div>
              <div class="cr-wss-row">
                ${featuredSsrs.map((sh) => `<button type="button" class="cr-wss-chip ${ownedSet.has(sh.id) ? 'is-got' : ''}" data-cr="inspect-hero" data-val="${sh.id}">
                  <img src="${artOf(sh.id, wearsStripInField(sh.id))}" alt="${sh.name}" decoding="async">
                  <div>
                    <b><i>SSR</i> ${sh.name}</b>
                    <small>${ELEM_META[sh.element].icon}${sh.element}·${sh.role}</small>
                  </div>
                </button>`).join('')}
              </div>
            </div>`}

            <div class="cr-wish-footer">
              <div class="cr-pity-box">
                <div class="cr-pity-top">
                  <span>${crSvg('crown', 13)} <b>${urLeft}</b> 抽内必得 UR · <b>${RATES.highLimit-cs.srStreak}</b> 抽内 SSR+</span>
                  <div class="cr-rate-chips"><em>UR ${RATES.ur}%</em><em>SSR ${RATES.ssr}%</em><em>SR ${100-RATES.ur-RATES.ssr}%</em></div>
                </div>
                <div class="cr-pity-track"><i style="width:${pityPct}%"></i></div>
              </div>
              <div class="cr-ticket-bar">
                <span>${crSvg("sparkle",13)} 契约信 <b>${st.pool.tickets}</b> 封</span>
                <span>${crSvg("heart",13)} 绯香 <b>${cs.gifts}</b> 瓶</span>
                <span>♥ 收录 <b>${owned.length}/20</b></span>
              </div>
              <div class="cr-draw-btns is-wish-dock">
                <button type="button" class="ctl cr-wish-btn is-single" data-cr="pull" data-val="1" ${st.pool.tickets < 1 ? 'disabled' : ''}>
                  <b>单次祈愿</b>
                  <small>契约信 × 1</small>
                </button>
                <button type="button" class="ctl gold cr-wish-btn is-ten" data-cr="pull" data-val="10" ${st.pool.tickets < 10 ? 'disabled' : ''}>
                  <b>${crSvg('sparkle', 15)} 十连绯月祈愿</b>
                  <small>契约信 × 10 · 必出 SSR/UR</small>
                </button>
                <button type="button" class="ctl cr-wish-btn is-trial" data-cr="pull-trial">
                  <b>免费试抽</b>
                  <small>沿用当前保底</small>
                </button>
              </div>
            </div>
          </div>
        </div>

        ${showPoolPreview ? `<section class="cr-gacha-roster-preview" aria-label="卡池收录群芳一览">
          <div class="cr-grp-head">
            <h4>${crSvg('sparkle', 14)} 绯月卡池名录 <em>8 SSR（含褪衣 CG）+ 8 SR</em></h4>
            <span>重复抽取转化经验 +50 · 好感 +1</span>
          </div>
          <div class="cr-grp-grid">
            ${featuredPool.map((h) => {
              const got = ownedSet.has(h.id)
              return `<button type="button" class="cr-grp-card rank-${h.rank.toLowerCase()} ${got ? 'is-owned' : 'is-unowned'}" data-cr="inspect-hero" data-val="${h.id}">
                <img src="${artOf(h.id, wearsStripInField(h.id))}" alt="${h.full}" loading="lazy" decoding="async">
                <i>${h.rank}</i>
                <em>${h.element}·${h.role}</em>
                <span><b>${h.name}</b><small>${got ? '已结契' : '待邂逅'}</small></span>
              </button>`
            }).join('')}
          </div>
        </section>` : ''}
      </div>`
    }

    const GENSHIN_ELEM_THEME = {
      月: { main: '#d89eff', glow: '#a450ff', deep: '#220b38', tint: 'rgba(154, 68, 235, .32)' },
      水: { main: '#7ce8ff', glow: '#2eb8ff', deep: '#0a233f', tint: 'rgba(46, 166, 242, .30)' },
      风: { main: '#84f5cb', glow: '#2ad69f', deep: '#0b2d2a', tint: 'rgba(44, 206, 154, .28)' },
      火: { main: '#ff8093', glow: '#ff3868', deep: '#3b0b1e', tint: 'rgba(235, 52, 102, .32)' },
      光: { main: '#ffe394', glow: '#ffb84a', deep: '#35200c', tint: 'rgba(244, 184, 72, .30)' },
    }

    function orderedHaremRoster() {
      const owned = new Set(allOwnedIds(st, cs))
      const rankWeight = { UR: 0, SSR: 1, SR: 2 }
      return [...ROSTER].sort((a, b) => {
        const oa = owned.has(a.id) ? 0 : 1
        const ob = owned.has(b.id) ? 0 : 1
        if (oa !== ob) return oa - ob
        const sa = cs.squad.indexOf(a.id)
        const sb = cs.squad.indexOf(b.id)
        const ia = sa >= 0 ? sa : 99
        const ib = sb >= 0 ? sb : 99
        if (ia !== ib) return ia - ib
        const ra = rankWeight[a.rank] ?? 3
        const rb = rankWeight[b.rank] ?? 3
        if (ra !== rb) return ra - rb
        return a.id - b.id
      })
    }

    function switchHaremHero(nextId, dir = 1) {
      const target = heroById(Number(nextId))
      if (!target) return
      const rail = root.querySelector('.cr-gh-avatars')
      if (rail) haremAvatarScrollLeft = rail.scrollLeft
      const changed = inspectedHeroId !== target.id
      inspectedHeroId = target.id
      haremStripped = wearsStripInField(target.id)
      haremTouchQuote = ''
      showHaremDrawer = false
      sfx?.('tap')
      render()
      const newRail = root.querySelector('.cr-gh-avatars')
      if (newRail) {
        newRail.scrollLeft = haremAvatarScrollLeft
        const activeAva = newRail.querySelector('.cr-gh-ava.on')
        if (activeAva) {
          const rLeft = activeAva.offsetLeft
          const rRight = rLeft + activeAva.offsetWidth
          if (rLeft < newRail.scrollLeft + 24 || rRight > newRail.scrollLeft + newRail.clientWidth - 24) {
            newRail.scrollTo?.({ left: Math.max(0, rLeft - newRail.clientWidth * 0.42), behavior: 'smooth' })
          }
        }
      }
      if (changed && !cs.liteFx) {
        const figEl = root.querySelector('.cr-gh-figure')
        const rightEl = root.querySelector('.cr-gh-right')
        const leftEl = root.querySelector('.cr-gh-identity')
        figEl?.animate?.(
          [
            { opacity: 0.12, transform: `translate3d(${dir * 32}px, 6px, 0) scale(0.972)` },
            { opacity: 1, transform: 'translate3d(0, 0, 0) scale(1)' },
          ],
          { duration: 260, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
        )
        rightEl?.animate?.(
          [
            { opacity: 0.25, transform: 'translate3d(16px, 0, 0)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' },
          ],
          { duration: 230, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
        )
        leftEl?.animate?.(
          [
            { opacity: 0.3, transform: 'translate3d(-12px, 0, 0)' },
            { opacity: 1, transform: 'translate3d(0, 0, 0)' },
          ],
          { duration: 220, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
        )
      }
    }

    function stepHaremHero(delta) {
      const ordered = orderedHaremRoster()
      if (!ordered.length) return
      const idx = Math.max(0, ordered.findIndex((x) => x.id === inspectedHeroId))
      const next = ordered[(idx + delta + ordered.length) % ordered.length]
      if (next) switchHaremHero(next.id, delta >= 0 ? 1 : -1)
    }

    function renderHarem() {
      const owned = new Set(allOwnedIds(st, cs))
      const ordered = orderedHaremRoster()
      const h = heroById(inspectedHeroId) || ordered[0] || ROSTER[0]
      const isOwned = owned.has(h.id)
      const inSquad = cs.squad.includes(h.id)
      const lv = heroLevel(st, cs, h.id)
      const rel = heroRelic(st, cs, h.id)
      const stObj = levelStats(h, lv, rel)
      const bond = heroBond(st, cs, h.id)
      const tier1 = bond >= 3
      const tier2 = isStripUnlocked(st, cs, h)
      const videoStage = videoStageForHero(h.id)
      const tier3 = bond >= 20 || (videoStage?.unlockVideo && cs.videos.includes(videoStage.unlockVideo.key))
      const showStrip = !!(h.stripArt && haremStripped)
      const permanentStrip = cs.wearStrip.includes(h.id)
      const bossTameStage = surrenderStageForHero(h.id)
      const pleasure = Math.min(100, pleasureByHero[h.id] || 0)
      const pStage = pleasure >= 80 ? 3 : pleasure >= 40 ? 2 : 1
      const blushAlpha = (0.12 + (pleasure / 100) * 0.54).toFixed(2)
      const sweatAlpha = pleasure >= 35 ? Math.min(0.92, (pleasure - 25) / 72).toFixed(2) : '0'
      const bondPct = Math.min(100, Math.round((bond / 20) * 100))
      const em = ELEM_META[h.element] || ELEM_META.火
      const et = GENSHIN_ELEM_THEME[h.element] || GENSHIN_ELEM_THEME.火
      const vMeta = VOICE_META[h.voiceType] || VOICE_META[1]
      const rPassive = ROLE_PASSIVES[h.role]
      const nextBondGoal = !tier1
        ? `再升 ${Math.max(1, 3 - bond)} 点好感解锁【微醺深触喘息】`
        : !tier2
          ? `再升 ${Math.max(1, 10 - bond)} 点好感解锁【${h.stripArt ? '闺房褪衣常驻' : '战场绯红微醺态'}】`
          : !tier3
            ? `再升 ${Math.max(1, 20 - bond)} 点好感解锁【专属侍寝视频】`
            : '✦ 三阶闺房亲密特权已全部解锁'

      return `<div class="cr-hub is-genshin-harem" style="--ec:${et.main};--ec-glow:${et.glow};--ec-deep:${et.deep};--ec-tint:${et.tint}">
        <header class="cr-gh-topbar">
          <button type="button" class="cr-gh-step" data-cr="step-harem" data-val="-1" aria-label="上一位女伴" title="上一位女伴 (←)">‹</button>
          <div class="cr-gh-avatars" role="tablist" aria-label="二十群芳顶部切换栏">
            ${ordered.map((item) => {
              const got = owned.has(item.id)
              const active = item.id === h.id
              const itemElem = ELEM_META[item.element] || ELEM_META.火
              const itemInSq = cs.squad.includes(item.id)
              return `<button type="button" role="tab" aria-selected="${active}" class="cr-gh-ava rank-${item.rank.toLowerCase()} ${active ? 'on' : ''} ${got ? 'is-owned' : 'is-locked'}" style="--ac:${itemElem.color}" data-cr="select-harem" data-val="${item.id}" title="${item.rank} · ${item.full}${got ? ` (好感 ♥${heroBond(st, cs, item.id)})` : ' (待邂逅)'}">
                <span class="cr-gha-ring">
                  <img src="${artOf(item.id, wearsStripInField(item.id))}" alt="${item.name}" loading="lazy" decoding="async">
                  <i class="cr-gha-elem">${itemElem.icon}</i>
                  ${itemInSq ? '<u class="cr-gha-sq" title="出战中">⚔</u>' : !got ? '<u class="cr-gha-lock">🔒</u>' : ''}
                </span>
                <b>${item.name}</b>
              </button>`
            }).join('')}
          </div>
          <button type="button" class="cr-gh-step" data-cr="step-harem" data-val="1" aria-label="下一位女伴" title="下一位女伴 (→)">›</button>
          <button type="button" class="cr-gh-all-btn ${showHaremDrawer ? 'on' : ''}" data-cr="toggle-harem-drawer" aria-expanded="${showHaremDrawer}">${crSvg('sparkle', 13)}<span>总览 ${owned.size}/20</span></button>
        </header>

        <div class="cr-gh-stage">
          <div class="cr-gh-backdrop" aria-hidden="true">
            <div class="cr-gh-bg-echo"><img src="${artOf(h.id, showStrip)}" alt="" decoding="async"></div>
            <div class="cr-gh-aura"></div>
            <span class="cr-gh-watermark">${em.icon}</span>
            <div class="cr-gh-embers"><i></i><i></i><i></i><i></i><i></i><i></i></div>
          </div>

          <aside class="cr-gh-left">
            <div class="cr-gh-identity">
              <div class="cr-gh-rank-line">
                <i class="cr-gh-rank rank-${h.rank.toLowerCase()}">${h.rank}</i>
                <span class="cr-gh-elem-tag">${em.icon} ${h.element}系 · ${h.role}</span>
                ${inSquad ? '<em class="cr-gh-squad-chip">⚔ 出战中</em>' : !isOwned ? '<em class="cr-gh-unowned-chip">待邂逅</em>' : ''}
              </div>
              <h2>${h.full}</h2>
              <div class="cr-gh-meta-pills">
                <span class="cr-hd-lv-pill">${isOwned ? `Lv.${lv}` : '预览态'}</span>
                <span class="cr-hd-bond-pill">♥ 好感 <b class="cr-hd-bond-val">${bond}</b></span>
                <span class="cr-persona-chip">${h.personaTag}</span>
              </div>
              <p class="cr-gh-bio">${h.personaBio}</p>
              <div class="cr-voice-audition is-gh-voice" role="group" aria-label="真人声优声线试听">
                <span class="cr-va-label">${crSvg('voice', 11)} ${vMeta.label}</span>
                <button type="button" class="cr-va-btn" data-cr="audition-voice" data-val="${h.id}:tease">🔊 微喘</button>
                <button type="button" class="cr-va-btn is-hot" data-cr="audition-voice" data-val="${h.id}:climax">♥ 绝顶</button>
              </div>
            </div>

            <nav class="cr-gh-vtabs" role="tablist" aria-label="角色详情分栏">
              <button type="button" role="tab" aria-selected="${haremSubTab === 'intimate'}" class="${haremSubTab === 'intimate' ? 'on' : ''}" data-cr="harem-subtab" data-val="intimate">
                <i aria-hidden="true">◆</i><span>♥ 闺房宠幸</span>
              </button>
              <button type="button" role="tab" aria-selected="${haremSubTab === 'combat'}" class="${haremSubTab === 'combat' ? 'on' : ''}" data-cr="harem-subtab" data-val="combat">
                <i aria-hidden="true">◆</i><span>⚔ 属性与秘饰</span>
              </button>
              <button type="button" role="tab" aria-selected="${haremSubTab === 'skills'}" class="${haremSubTab === 'skills' ? 'on' : ''}" data-cr="harem-subtab" data-val="skills">
                <i aria-hidden="true">◆</i><span>✦ 战技与奥义</span>
              </button>
            </nav>

            <div class="cr-gh-pose-dock">
              ${h.stripArt ? `<button type="button" class="cr-gh-pose-btn ${showStrip ? 'is-strip-on' : ''}" data-cr="toggle-strip">👗 ${showStrip ? '切回战斗盛装' : tier2 ? '切换闺房褪衣CG' : '试览闺房褪衣CG'}</button>` : ''}
              ${h.id <= 4 ? `<button type="button" class="cr-gh-3d-btn" data-cr="jump-3d-room" data-val="${h.id}">✨ 3D 闺房试衣与留影</button>` : ''}
              <button type="button" class="cr-gh-pure-btn" data-cr="toggle-fullscreen-boudoir">${crSvg('expand', 12)}<span>纯净全屏 2.5D 直触</span></button>
            </div>
          </aside>

          <div class="cr-gh-center">
            <span class="cr-gh-pedestal" aria-hidden="true"></span>
            <div class="cr-gh-figure ${showStrip ? 'is-strip' : ''} ${pStage === 3 ? 'is-climax' : pStage === 2 ? 'is-aroused' : ''}" style="--blush-alpha:${blushAlpha};--sweat-alpha:${sweatAlpha}">
              <img class="cr-gh-portrait" src="${artOf(h.id, showStrip)}" alt="${h.full}" decoding="async">
              ${eyelids(showStrip && h.stripArt ? h.stripArt : 'asset' + h.id + '.webp') ? `<span class="cr-blink-canvas" data-blink-unit="harem-${h.id}" data-blink-key="${showStrip && h.stripArt ? h.stripArt : 'asset' + h.id + '.webp'}" data-blink-fit="contain" data-blink-mood="${pStage >= 2 ? 'aroused' : 'idle'}" aria-hidden="true"><canvas hidden></canvas></span>` : ''}
              <div class="cr-bt-blush" aria-hidden="true"></div>
              <div class="cr-bt-sheen" aria-hidden="true"></div>
              <div class="cr-bt-sweat" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
              <button type="button" class="cr-hotspot is-chest" data-cr="touch-hero" data-val="${h.id}:chest" title="轻揉酥胸" aria-label="轻揉酥胸"><i>♥</i><span>酥胸</span></button>
              <button type="button" class="cr-hotspot is-waist" data-cr="touch-hero" data-val="${h.id}:waist" title="抚弄纤腰" aria-label="抚弄纤腰"><i>♥</i><span>纤腰</span></button>
              <button type="button" class="cr-hotspot is-legs" data-cr="touch-hero" data-val="${h.id}:legs" title="摩挲丝袜" aria-label="摩挲丝袜"><i>♥</i><span>丝袜</span></button>
            </div>
            <span class="cr-gh-pleasure-pill">♥ 快感 <b class="cr-hd-pleasure-val">${pleasure}%</b> · 轻触立绘敏感带升温</span>
          </div>

          <section class="cr-gh-right" aria-label="${h.full}详情面板">
            ${haremSubTab === 'combat' ? `
              <div class="cr-gh-panel-body is-combat-pane">
                <div class="cr-gh-card">
                  <div class="cr-ghc-head">
                    <strong>角色属性 · ${h.job}</strong>
                    <em>战力 ${stObj.power}</em>
                  </div>
                  <div class="cr-gh-stat-rows">
                    <div><span>♥ 生命上限</span><b>${stObj.maxHp}</b></div>
                    <div><span>⚔ 攻击强度</span><b>${stObj.atk}</b></div>
                    <div><span>⚡ 敏捷速度</span><b>${stObj.spd}</b></div>
                    <div><span>🎯 元素职能</span><b>${crElemSvg(h.element)} ${h.element} · ${h.role}</b></div>
                  </div>
                  <div class="cr-gh-dual-actions">
                    <button type="button" class="ctl gold" data-cr="train-up" data-val="${h.id}" ${!isOwned || st.pool.tickets < 1 ? 'disabled' : ''}>⚡ 特训升级 (耗1信 · 余${st.pool.tickets})</button>
                    ${isOwned
                      ? `<button type="button" class="ctl ${inSquad ? 'is-on-squad' : ''}" data-cr="toggle-squad" data-val="${h.id}">${inSquad ? '✓ 已在出战小队' : '⚔ 编入出战小队'}</button>`
                      : `<button type="button" class="ctl" data-cr="tab" data-val="gacha">✦ 前往召唤获取</button>`}
                  </div>
                </div>

                <button type="button" class="cr-gh-card is-interactive ${rel ? 'is-equipped' : ''}" data-cr="open-relic-picker" data-val="${h.id}">
                  <div class="cr-ghc-row">
                    <i class="cr-ghc-icon">${rel ? rel.icon : '💍'}</i>
                    <div>
                      <strong>${rel ? `情趣秘饰：${rel.name}` : `佩戴闺房情趣秘饰 (${cs.relics.length}/${CRUSADE_RELICS.length})`}</strong>
                      <small>${rel ? rel.desc : '点击打开秘饰衣匣对比词条、自由佩戴'}</small>
                    </div>
                    <span class="cr-relic-cycle">${rel ? '更换' : '挑选'}</span>
                  </div>
                </button>

                ${h.stripArt ? `<button type="button" class="cr-gh-card is-interactive ${permanentStrip ? 'is-equipped' : ''}" data-cr="toggle-wear-strip" data-val="${h.id}" ${!tier2 ? 'disabled' : ''}>
                  <div class="cr-ghc-row">
                    <i class="cr-ghc-icon">👗</i>
                    <div>
                      <strong>${permanentStrip ? '战场常驻褪衣：已开启 ✓' : '战场常驻褪衣出战'}</strong>
                      <small>${tier2 ? '直接穿着闺房私密蕾丝造型进入战斗' : '好感达 ♥10 或通关解锁褪衣 CG 后可开启'}</small>
                    </div>
                  </div>
                </button>` : ''}
              </div>
            ` : haremSubTab === 'skills' ? `
              <div class="cr-gh-panel-body is-skills-pane">
                <div class="cr-gh-skill-card">
                  <header><b>普攻 · ${h.basic.name}</b><em>+1✦ 战技点</em></header>
                  <p>${h.basic.desc}</p>
                </div>
                <div class="cr-gh-skill-card">
                  <header><b>战技 · ${h.skill.name}</b><em>-1✦ 战技点</em></header>
                  <p>${h.skill.desc}</p>
                </div>
                <div class="cr-gh-skill-card is-ult-card">
                  <header><b>绝顶褪衣大招 · ${h.ult.name}</b><em>100%绯欲 / 揉捏顺从</em></header>
                  <p>${h.ult.desc}</p>
                </div>
                ${rPassive ? `<div class="cr-gh-skill-card is-passive-card">
                  <header><b>${h.role}专精 · ${rPassive.name}</b><em>常驻被动</em></header>
                  <p>${rPassive.desc}</p>
                </div>` : ''}
              </div>
            ` : `
              <div class="cr-gh-panel-body is-intimate-pane">
                <div class="cr-intimacy-bar-card">
                  <div class="cr-ibc-top">
                    <div class="cr-ibc-steps">
                      <span class="cr-im-step ${tier1 ? 'is-on' : ''}"><b>${tier1 ? '✦' : '①'} ♥3</b> 微醺深触</span>
                      <span class="cr-im-step ${tier2 ? 'is-on' : ''}"><b>${tier2 ? '✦' : '②'} ♥10</b> ${h.stripArt ? '闺房褪衣CG' : '微醺常驻'}</span>
                      <span class="cr-im-step ${tier3 ? 'is-on' : ''}"><b>${tier3 ? '✦' : '③'} ♥20</b> 侍寝视频</span>
                    </div>
                  </div>
                  <div class="cr-ibc-track-row">
                    <div class="cr-im-track"><i class="cr-hd-bond-fill" style="width:${bondPct}%"></i></div>
                    <small class="cr-hd-bond-goal">${nextBondGoal}</small>
                  </div>
                  <button type="button" class="ctl gold cr-feed-incense-btn is-full-btn" data-cr="gift-incense" data-val="${h.id}" ${!isOwned || cs.gifts < 1 ? 'disabled' : ''}>🎁 喂养催情绯香 (+5♥ · 持有 ${cs.gifts} 瓶)</button>
                </div>

                <div class="cr-boudoir-whisper-card">
                  <div class="cr-bw-head">
                    <span class="cr-bw-label">${haremTouchQuote ? (tier1 ? '♥ 微醺深触反馈' : '♥ 敏感带反馈') : '🌙 闺房私语'}</span>
                    <div class="cr-bw-touches" role="group" aria-label="敏感部位抚摸">
                      <button type="button" data-cr="touch-hero" data-val="${h.id}:chest">👙 酥胸</button>
                      <button type="button" data-cr="touch-hero" data-val="${h.id}:waist">🎀 纤腰</button>
                      <button type="button" data-cr="touch-hero" data-val="${h.id}:legs">🧦 丝袜</button>
                    </div>
                  </div>
                  <p class="cr-bw-quote">${haremTouchQuote || h.boudoirLine}</p>
                </div>

                <div class="cr-gh-exp-stack">
                  <button type="button" class="cr-bexp-card is-tryst ${cs.completedTrysts?.includes(h.id) ? '' : 'is-unlocked'}" data-cr="open-tryst" data-val="${h.id}">
                    <i>🌙</i>
                    <div>
                      <strong>${cs.completedTrysts?.includes(h.id) ? '重温闺房侍寝小剧场 ✓' : '闺房侍寝小剧场'}</strong>
                      <small>${cs.completedTrysts?.includes(h.id) ? '专属双选夜话已收录' : '双选调情夜话 · 首次 +4♥ & +60经验'}</small>
                    </div>
                  </button>
                  <button type="button" class="cr-bexp-card is-video ${tier3 ? 'is-unlocked' : ''}" data-cr="play-hero-video" data-val="${h.id}">
                    <i>🎬</i>
                    <div>
                      <strong>${tier3 ? '▶ 播放专属侍寝动态视频' : '专属侍寝动态视频'}</strong>
                      <small>${tier3 ? '实机 MP4 剧情已解锁' : `好感达 ♥20 或通关 ${videoStage?.code || '首领'} 解锁`}</small>
                    </div>
                  </button>
                </div>

                ${(h.stripArt && tier2) || (bossTameStage && (cs.cleared.includes(bossTameStage.id) || tier2)) || h.id <= 8 ? `<div class="cr-hd-extra-strip">
                  ${h.stripArt && tier2 ? `<button type="button" class="cr-extra-pill ${permanentStrip ? 'on' : ''}" data-cr="toggle-wear-strip" data-val="${h.id}">👗 ${permanentStrip ? '常驻褪衣出战 ✓' : '设为常驻褪衣出战'}</button>` : ''}
                  ${bossTameStage && (cs.cleared.includes(bossTameStage.id) || tier2) ? `<button type="button" class="cr-extra-pill" data-cr="open-surrender" data-val="${bossTameStage.id}">♥ 重温女皇臣服调教</button>` : ''}
                  ${h.id <= 4 ? `<button type="button" class="cr-extra-pill" data-cr="jump-3d-room" data-val="${h.id}">✨ 3D 试衣留影</button>` : ''}
                  ${h.id <= 8 ? `<button type="button" class="cr-extra-pill" data-cr="open-3d-weapon" data-val="${h.id}">🗡 3D 专属兵装</button>` : ''}
                  ${h.id <= 4 ? `<button type="button" class="cr-extra-pill" data-cr="jump-date" data-val="${h.id}">💌 海港专属约会</button>` : ''}
                </div>` : ''}
              </div>
            `}
          </section>

          ${showHaremDrawer ? `<div class="cr-gh-drawer-backdrop" data-cr="toggle-harem-drawer">
            <div class="cr-gh-drawer" role="dialog" aria-label="二十群芳全员名录" onclick="event.stopPropagation()">
              <div class="cr-ghd-head">
                <h4>${crSvg('heart', 15)} 二十群芳全员总览 <em>已结契 ${owned.size} / 20（已拥有排前）</em></h4>
                <button type="button" class="cr-pill" data-cr="toggle-harem-drawer">收起 ×</button>
              </div>
              <div class="cr-ghd-grid">
                ${ordered.map((item) => {
                  const got = owned.has(item.id)
                  const itemBond = heroBond(st, cs, item.id)
                  const active = item.id === h.id
                  return `<button type="button" class="cr-rthumb-v2 rank-${item.rank.toLowerCase()} ${active ? 'on' : ''} ${got ? '' : 'locked'}" data-cr="select-harem" data-val="${item.id}" aria-pressed="${active}">
                    <img src="${artOf(item.id, wearsStripInField(item.id))}" alt="${item.name}" loading="lazy" decoding="async">
                    <div class="cr-rt-meta">
                      <span><i>${item.rank}</i> ${ELEM_META[item.element].icon}${item.element}·${item.role}</span>
                      <b>${item.full}</b>
                      <small>${got ? `Lv.${heroLevel(st, cs, item.id)} · ♥ ${itemBond}` : '待邂逅'}</small>
                    </div>
                  </button>`
                }).join('')}
              </div>
            </div>
          </div>` : ''}
        </div>
      </div>`
    }

    // 🎞️ 春宵回想馆：四分类按需一屏切换（侍寝视频 / 闺房褪衣CG / 臣服与夜话 / 裂隙妖姬）
    function renderGallery() {
      const owned = new Set(allOwnedIds(st, cs))
      const videoHeroMap = { 3: 1, 6: 14, 9: 10, 10: 4, 11: 11, 12: 9 }
      const videoStages = STAGES.filter((s) => s.unlockVideo)
      const cgHeroes = [...ROSTER.filter((h) => h.stripArt)].sort((a, b) => (a.rank === b.rank ? a.id - b.id : a.rank === 'UR' ? -1 : 1))
      const surrenderStages = STAGES.filter((s) => s.surrender)
      const openSurrenderCount = surrenderStages.filter((s) => {
        const bh = heroById(s.bossHeroId)
        return cs.cleared.includes(s.id) || (bh && heroBond(st, cs, bh.id) >= 10)
      }).length
      const galTabs = [
        ['videos', '🎬 侍寝视频', `${cs.videos.length}/6`],
        ['cgs', '👗 闺房褪衣CG', `${cs.outfits.length}/${ALL_BOUDOIR_ARTS.length}`],
        ['stories', '♥ 臣服与夜话', `${openSurrenderCount + owned.size}/${surrenderStages.length + 20}`],
        ['bestiary', '👾 裂隙妖姬', `${ENEMY_BESTIARY.length}`],
      ]

      return `<div class="cr-gallery-wrap is-tabbed-gallery">
        <div class="cr-gal-topbar">
          <h3>${crSvg('cinema', 19)} 春宵回想</h3>
          <div class="cr-gal-tabs" role="tablist" aria-label="回想馆分类">
            ${galTabs.map(([k, label, badge]) => `<button type="button" role="tab" aria-selected="${galleryTab === k}" class="cr-gal-tab ${galleryTab === k ? 'on' : ''}" data-cr="gallery-tab" data-val="${k}"><b>${label}</b><em>${badge}</em></button>`).join('')}
          </div>
        </div>

        ${galleryTab === 'cgs' ? `<section class="cr-gal-section" aria-label="十二群芳私密褪衣CG画廊">
          <div class="cr-gal-cgs is-compact-12">
            ${cgHeroes.map((h) => {
              const unlocked = isStripUnlocked(st, cs, h.id)
              const uStage = STAGES.find((s) => s.unlockOutfit?.art === h.stripArt)
              const bond = heroBond(st, cs, h.id)
              return `<article class="cr-gal-cg-card ${unlocked ? 'is-open' : 'is-locked'} is-${h.rank.toLowerCase()}">
                <div class="cr-gal-cg-art" role="button" tabindex="0" data-cr="${unlocked ? 'gallery-boudoir' : 'inspect-hero'}" data-val="${h.id}" aria-label="${h.full}私密褪衣CG">
                  <img src="${artOf(h.id, unlocked)}" alt="${h.full}" loading="lazy" decoding="async">
                  <span class="cr-gal-rank">${h.rank} · ${ELEM_META[h.element].icon}</span>
                  <em class="cr-gal-state">${unlocked ? '♥ 已解锁' : `🔒 ${uStage ? uStage.code : '♥10'}`}</em>
                </div>
                <div class="cr-gal-cg-foot">
                  <div>
                    <strong>${h.full}</strong>
                    <small>♥ ${bond} · ${h.personaTag}</small>
                  </div>
                  ${unlocked
                    ? `<button type="button" class="ctl gold" data-cr="gallery-boudoir" data-val="${h.id}">🔍 2.5D 直触</button>`
                    : `<button type="button" class="ctl" data-cr="inspect-hero" data-val="${h.id}">去喂香解锁</button>`}
                </div>
              </article>`
            }).join('')}
          </div>
        </section>` : galleryTab === 'stories' ? `<section class="cr-gal-section" aria-label="女皇臣服调教与二十群芳侍寝夜话">
          <div class="cr-gal-bosses">
            ${surrenderStages.map((s) => {
              const bh = heroById(s.bossHeroId)
              const open = cs.cleared.includes(s.id) || (bh && heroBond(st, cs, bh.id) >= 10)
              return `<div class="cr-gal-bcard ${open ? 'is-open' : 'is-locked'}">
                <img src="${artOf(bh.id, open)}" alt="${bh.full}" loading="lazy" decoding="async">
                <div>
                  <small>${s.code} 首领 · ${cs.tamedBosses.includes(s.id) ? '已臣服 ✓' : '待调教'}</small>
                  <strong>${s.surrender.title}</strong>
                  ${open
                    ? `<button type="button" class="ctl gold" data-cr="open-surrender" data-val="${s.id}">♥ 臣服调教</button>`
                    : `<button type="button" class="ctl" data-cr="start-stage" data-val="${s.id}">🔒 通关 ${s.code}</button>`}
                </div>
              </div>`
            }).join('')}
          </div>
          <div class="cr-gal-trysts" role="group" aria-label="二十群芳侍寝夜话">
            ${ROSTER.map((h) => {
              const got = owned.has(h.id)
              const done = cs.completedTrysts?.includes(h.id)
              return `<button type="button" class="cr-gal-tchip ${done ? 'is-done' : ''} ${got ? '' : 'is-locked'}" data-cr="open-tryst" data-val="${h.id}">
                <img src="${artOf(h.id, wearsStripInField(h.id))}" alt="${h.name}" loading="lazy" decoding="async">
                <span><b>${h.name}</b><small>${done ? '已阅 ✓' : got ? '🌙 夜话' : '🔒 未结契'}</small></span>
              </button>`
            }).join('')}
          </div>
        </section>` : galleryTab === 'bestiary' ? `<section class="cr-gal-section" aria-label="裂隙妖姬与魔物图鉴">
          <div class="cr-gal-bestiary">
            ${ENEMY_BESTIARY.map((m) => {
              const tr = FOE_TRAITS[m.trait] || FOE_TRAITS.aphro
              return `<article class="cr-gal-mcard trait-${tr.key}">
                <div class="cr-gal-mart">
                  <img src="${asset(m.art)}" alt="${m.name}" loading="lazy" decoding="async">
                  <span class="cr-gal-mstage">${m.stage}</span>
                  <em class="cr-foe-trait-chip trait-${tr.key}">${tr.icon}${tr.label}</em>
                </div>
                <div class="cr-gal-mbody">
                  <strong>${m.name}</strong>
                  <p>${m.desc}</p>
                </div>
              </article>`
            }).join('')}
          </div>
        </section>` : `<section class="cr-gal-section" aria-label="六幕实机动态侍寝视频馆">
          <div class="cr-gal-videos">
            ${videoStages.map((s) => {
              const hid = videoHeroMap[s.id] || s.bossHeroId || 1
              const h = heroById(hid) || ROSTER[0]
              const unlocked = cs.videos.includes(s.unlockVideo.key) || heroBond(st, cs, h.id) >= 20
              return `<article class="cr-gal-vcard ${unlocked ? 'is-open' : 'is-locked'}">
                <div class="cr-gal-vposter" role="button" tabindex="0" data-cr="${unlocked ? 'play-unlocked-video' : 'start-stage'}" data-val="${s.id}" aria-label="${s.unlockVideo.title}">
                  <img src="${artOf(h.id, unlocked && !!h.stripArt)}" alt="${s.unlockVideo.title}" loading="lazy" decoding="async">
                  <span class="cr-gal-vtag">${s.code} · ${h.rank} ${h.name}</span>
                  <i class="cr-gal-vplay">${unlocked ? '▶ MP4' : '🔒 待解锁'}</i>
                </div>
                <div class="cr-gal-vbody">
                  <strong>${s.unlockVideo.title}</strong>
                  <p>${s.unlockVideo.caption}</p>
                  ${unlocked
                    ? `<button type="button" class="ctl gold" data-cr="play-unlocked-video" data-val="${s.id}">▶ 播放视频</button>`
                    : `<button type="button" class="ctl" data-cr="start-stage" data-val="${s.id}">🔒 通关 ${s.code} 或 ♥20</button>`}
                </div>
              </article>`
            }).join('')}
          </div>
        </section>`}
      </div>`
    }

    let showGuideModal = false
    const TACTICAL_TIPS = [
      {
        key: 'tip_s1',
        match: (b) => b.stage.id === 1,
        text: '敌方未破盾自带 -32% 魔障减伤：先用普攻挂【元素印记】，再换异属性战技（快捷键 2）即可引爆【元素合欢反应】破防并触发双飞追击！',
      },
      {
        key: 'tip_s2',
        match: (b) => b.stage.id === 2 || (b.enemies.length > 1 && !(cs.seenTips || []).includes('tip_s2')),
        text: '前排未破防会替首领分担 36% 单体伤害！可点前排集火、按 Z/X/C 切换【破核/攻心/封脉】部位，或按 R 点燃【绯欲燃魂】群溅射破局！',
      },
      {
        key: 'tip_boss',
        match: (b) => !!b.stage.isBoss,
        text: '控盾打断技巧：留最后 1~2 格敌盾等首领【⚠狂暴蓄击 / ♥魅惑榨取】时一击破盾可完全眩晕！点女伴卡右上【宠幸】凑双人满欲可放【4 双姝合欢】！',
      },
    ]

    function renderTacticalOnboardingTip(b) {
      if (!b || b.phase !== 'play') return ''
      const seen = cs.seenTips || []
      const hit = TACTICAL_TIPS.find((t) => !seen.includes(t.key) && t.match(b))
      if (!hit) return ''
      return `<div class="cr-tactic-tip-bar" role="note">
        <b>战术锦囊</b>
        <span title="${hit.text}">${hit.text}</span>
        <button type="button" data-cr="toggle-guide">? 速查</button>
        <button type="button" data-cr="dismiss-tip" data-val="${hit.key}" aria-label="关闭此战术提示">知道了 ×</button>
      </div>`
    }

    function renderGuideOverlay() {
      if (!showGuideModal) return ''
      return `<div class="cr-guide-modal" role="dialog" aria-modal="true" aria-label="绯夜讨伐战术与合欢反应速查">
        <div class="cr-guide-box">
          <div class="cr-guide-head">
            <div>
              <small>TACTICAL &amp; ECSTASY COMPENDIUM · 绯夜讨伐一屏战术宝典</small>
              <h3>⚔ 核心战术博弈 &amp; 五属性合欢反应速查</h3>
            </div>
            <button type="button" class="ctl gold" data-cr="close-guide">返回战场 ×</button>
          </div>
          <div class="cr-guide-grid">
            <div class="cr-guide-card">
              <strong>① 弱点魔障 ◆ 与前排掩护</strong>
              <p>敌军未破盾自带 <b>-32% 魔障减伤</b>（重铠 <b>-46%</b>），且前排护卫未破防时替后排首领分担 <b>36% 单体伤害</b>。击破护盾立即翻转为 <b>1.55×~1.82× 崩解高易伤</b>并触发<b>破盾姐妹双飞追击</b>！</p>
            </div>
            <div class="cr-guide-card">
              <strong>② 控盾打断 vs 42% 二阶锁血觉醒</strong>
              <p>首领普通回合破盾仍会发动 46% 威力的【破防反扑】；唯有在其蓄力<b>【⚠魔核狂暴 / ♥魅惑榨取】</b>时一击破盾，才触发<b>⚡完全眩晕 + 返还 1✦ + 全队 +25% 绯欲</b>！首领降至 42% 血量会锁血释放魔潮震波。</p>
            </div>
            <div class="cr-guide-card">
              <strong>③ 五属性 6 大【元素合欢反应】</strong>
              <p>普攻/迷香挂印 → <b>异色战技/燃魂/奥义</b>引爆：<b>火+风【烈风焚城】</b>群溅射｜<b>火+水【绯雾蒸腾】</b>+35%伤&amp;破绽魂珠｜<b>火+光【炽阳圣裁】</b>多破1盾｜<b>水/风+光【圣泉极光】</b>回血赋盾｜<b>月+光【破戒极昼】</b>无视前排掩护｜<b>月+火/水/风【魅影蚀心】</b>破绽+虚弱。</p>
            </div>
            <div class="cr-guide-card">
              <strong>④ 三部位瞄准 (Z/X/C) &amp; 绯欲燃魂 (R)</strong>
              <p><b>⚡破核(Z)</b>：对蓄力敌军多破 1 盾｜<b>♥攻心(X)</b>：挂破绽易伤并震落绯欲魂珠｜<b>🩸封脉(C)</b>：挂虚弱降敌攻 30%。按 <b>R【绯欲燃魂】</b>多耗 1✦ 将下一次普攻/战技强化为三段破盾群溅射！</p>
            </div>
            <div class="cr-guide-card">
              <strong>⑤ 催情双刃剑、爆衣觉醒 &amp; 精准弹反</strong>
              <p>女伴战损进入<b>👗褪衣觉醒</b>后<b>绯欲获取+22%、战技奥义伤+15%~18%</b>（受击+12%）。敌袭时，<b>心形变金就点击或按空格</b>，触发完美弹反，减伤 58%、反击削 1 盾并回复 1✦。其余时间按下只会招架，减伤 26%。</p>
            </div>
            <div class="cr-guide-card">
              <strong>⑥ 敏捷速度顺位 &amp; 四大职能专精</strong>
              <p>首回合按编队顺位开局连携，<b>第 2 回合起按实时速度（速↑/金铃/催情减速）抢先出手</b>，且速度 <b>≥122 获疾风增伤 +12%~20%</b>！快捷键：<b>1~4</b> 出招｜<b>R</b> 燃魂｜<b>Z/X/C</b> 部位瞄准｜<b>Q/W/E</b> 秘术｜<b>Space</b> 弹反。</p>
            </div>
          </div>
        </div>
      </div>`
    }

    let activePreviewKey = null
    let lastPreviewTurnSig = ''
    let activeRelicPickerHeroId = null

    function renderRelicPickerOverlay() {
      if (!activeRelicPickerHeroId) return ''
      const targetHero = heroById(activeRelicPickerHeroId)
      if (!targetHero) return ''
      syncUnlockedRelics(st, cs)
      const curRelicId = cs.equippedRelics?.[targetHero.id] || null
      return `<div class="cr-guide-modal is-relic-picker-modal" role="dialog" aria-modal="true" aria-label="${targetHero.full}闺房情趣秘饰衣匣" data-cr="close-relic-picker-bg">
        <div class="cr-guide-box is-relic-picker-box" onclick="event.stopPropagation()">
          <div class="cr-guide-head">
            <div>
              <span>💍 闺房情趣秘饰衣匣 · 已解锁 ${cs.relics.length}/${CRUSADE_RELICS.length}</span>
              <h3>为「${targetHero.full}」挑选贴身秘饰</h3>
            </div>
            <div class="cr-rp-head-btns">
              ${curRelicId ? `<button type="button" class="ctl" data-cr="equip-relic-pick" data-val="${targetHero.id}:">卸下当前秘饰</button>` : ''}
              <button type="button" class="cr-pill" data-cr="close-relic-picker">完成 ×</button>
            </div>
          </div>
          <div class="cr-relic-picker-grid">
            ${CRUSADE_RELICS.map((r) => {
              const unlocked = cs.relics.includes(r.id)
              const isCur = curRelicId === r.id
              const wearerEntry = Object.entries(cs.equippedRelics || {}).find(([, rk]) => rk === r.id)
              const wearerHero = wearerEntry ? heroById(Number(wearerEntry[0])) : null
              return `<button type="button" class="cr-rp-item ${isCur ? 'is-current' : ''} ${!unlocked ? 'is-locked' : ''}" data-cr="equip-relic-pick" data-val="${targetHero.id}:${r.id}">
                <i class="cr-rp-icon">${r.icon}</i>
                <div class="cr-rp-copy">
                  <div class="cr-rp-top">
                    <strong>${r.name}</strong>
                    ${isCur ? '<em class="is-on">当前佩戴 ✓</em>' : wearerHero ? `<em class="is-other">${wearerHero.name}佩戴中</em>` : unlocked ? '<em>可佩戴</em>' : '<em class="is-lock">未解锁</em>'}
                  </div>
                  <b class="cr-rp-short">${r.short}</b>
                  <small>${unlocked ? r.desc : `🔒 ${r.unlockHint}`}</small>
                </div>
              </button>`
            }).join('')}
          </div>
        </div>
      </div>`
    }

    function formatPreviewBadgesHtml(pv) {
      return pv?.tags?.length
        ? `<span class="cr-sk-forecasts">${pv.tags
            .map((tg) => (typeof tg === 'string' ? `<i class="tone-rxn">${tg}</i>` : `<i class="tone-${tg.tone || 'shred'}">${tg.text}</i>`))
            .join('')}</span>`
        : ''
    }

    function patchLiteFxDOM() {
      root.classList.toggle('is-lite-fx', !!cs.liteFx)
      if (typeof document !== 'undefined') document.body.classList.toggle('is-lite-fx', !!cs.liteFx)
      root.querySelectorAll('[data-cr="toggle-lite-fx"]').forEach((el) => {
        el.setAttribute('aria-pressed', String(!!cs.liteFx))
        if (el.classList.contains('cr-lite-toggle')) {
          el.classList.toggle('on', !!cs.liteFx)
          const sp = el.querySelector('span')
          if (sp) sp.textContent = `🍃 ${cs.liteFx ? '顺滑已开' : '顺滑模式'}`
        } else {
          el.classList.toggle('is-lite-on', !!cs.liteFx)
          const sp = el.querySelector('span')
          if (sp) sp.textContent = el.classList.contains('is-icon-only') ? '🍃' : cs.liteFx ? '🍃顺滑' : '🍃特效'
        }
      })
    }

    // 零 innerHTML 全量重绘：原地更新集火目标、部位锁定与技能预演徽章，避免立绘 <img> 销毁重解码
    function patchBattleLightweightControls() {
      const screenEl = root.querySelector('.cr-battle-screen')
      if (!screenEl || !battle || battle.phase !== 'play') {
        render()
        return
      }
      const b = battle
      const actor = b.allies[b.activeIdx] || b.allies[0]
      const tgtNameEl = screenEl.querySelector('.cr-bstage-tags > span:first-child b')
      if (tgtNameEl && b.enemy) tgtNameEl.textContent = b.enemy.name

      b.enemies.forEach((foe, eIdx) => {
        const card = screenEl.querySelector(`.cr-enemy-card[data-eidx="${eIdx}"]`)
        if (!card) return
        const dead = foe.hp <= 0
        const isTargeted = eIdx === b.targetIdx && !dead
        card.classList.toggle('is-targeted', isTargeted)
        card.setAttribute('aria-pressed', String(isTargeted))
        const lockTag = card.querySelector('.cr-bh-top strong i')
        if (lockTag) {
          lockTag.classList.toggle('is-lock', isTargeted)
          lockTag.textContent = isTargeted ? '集火锁定' : foe.roleTag
        }
        const headLayer = card.querySelector('.cr-doll-garment.part-head')
        if (headLayer) headLayer.classList.toggle('is-peeled', !!foe.strippedParts?.chest)
        card.querySelectorAll('.cr-part-hotspot').forEach((hs) => {
          const [, pKey] = String(hs.dataset.val || '').split(':')
          const pMeta = STRIP_PARTS.find((p) => p.key === pKey)
          if (!pMeta) return
          const peeled = !!foe.strippedParts?.[pKey]
          const guarded = !peeled && foe.guardedPart === pKey
          const locked = !peeled && isTargeted && (foe.activePart || 'chest') === pKey
          hs.classList.toggle('is-peeled', peeled)
          hs.classList.toggle('is-guarded', guarded)
          hs.classList.toggle('is-locked', locked)
          const ic = hs.querySelector('i')
          const sp = hs.querySelector('span')
          if (ic) ic.textContent = peeled ? '♥' : guarded ? '🙈' : locked ? '🎯' : '👙'
          if (sp) sp.textContent = peeled ? `${pMeta.label}已褪` : guarded ? `${pMeta.label}·护羞` : locked ? `锁定${pMeta.label}` : `攻${pMeta.label}`
        })
      })

      if (actor) {
        const dualPartner = findDualUltPartner(b)
        const pvBasic = previewBattleMove(b, 'basic')
        const pvSkill = previewBattleMove(b, 'skill')
        const pvUlt = previewBattleMove(b, 'ult')
        const pvDual = dualPartner ? previewBattleMove(b, 'dualUlt') : null
        const basicTop = screenEl.querySelector('.cr-sk-btn[data-val="basic"] .cr-sk-top')
        if (basicTop) basicTop.innerHTML = `<b>${actor.hero.basic.name}</b>${formatPreviewBadgesHtml(pvBasic)}<em class="is-sp-gain">+1✦</em>`
        const skillTop = screenEl.querySelector('.cr-sk-btn[data-val="skill"] .cr-sk-top')
        if (skillTop) skillTop.innerHTML = `<b>${actor.hero.skill.name}</b>${formatPreviewBadgesHtml(pvSkill)}<em class="is-sp-cost">-1✦</em>`
        const ultTop = screenEl.querySelector('.cr-sk-btn[data-val="ult"] .cr-sk-top')
        if (ultTop && !b.kneadState?.readyForUlt) {
          ultTop.innerHTML = `<b>${actor.hero.ult.name}</b>${formatPreviewBadgesHtml(pvUlt)}<em>${actor.lust >= 100 ? '奥义就绪' : `${actor.lust}%`}</em>`
        }
        const dualTop = screenEl.querySelector('.cr-sk-btn[data-val="dualUlt"] .cr-sk-top')
        if (dualTop && dualPartner) {
          dualTop.innerHTML = `<b>双姝合欢 · ${actor.hero.name}×${dualPartner.hero.name}</b>${formatPreviewBadgesHtml(pvDual)}<em>合欢极乐</em>`
        }
      }

      const turnSig = `${b.round}-${b.activeIdx}-${actor?.id || 0}`
      if (lastPreviewTurnSig !== turnSig) {
        lastPreviewTurnSig = turnSig
        activePreviewKey = null
      }
      if (activePreviewKey) {
        const keepKey = activePreviewKey
        clearLiveMovePreview()
        applyLiveMovePreview(keepKey)
      }
    }

    // 60fps 偷袭揉捏零重绘 DOM 更新：平滑下降防备心条、果冻微颤立绘、并在进入 ≤25% 顺从区间瞬间点亮绝顶褪衣大招！
    function patchKneadDOM(kRes) {
      if (!kRes?.ok || !battle || !battle.kneadState?.active) return
      const b = battle
      const eIdx = b.kneadState.enemyIdx
      const screenEl = root.querySelector('.cr-battle-screen')
      if (!screenEl) return
      const card = screenEl.querySelector(`.cr-enemy-card[data-eidx="${eIdx}"]`)
      if (card) {
        const meter = card.querySelector('.cr-guard-meter')
        if (meter) {
          meter.classList.toggle('is-sweet', kRes.readyForUlt)
          meter.classList.toggle('is-knead', !kRes.readyForUlt)
        }
        const gVal = card.querySelector('.cr-guard-val')
        if (gVal) gVal.textContent = `${kRes.guard}%`
        const gFill = card.querySelector('.cr-guard-fill')
        if (gFill) gFill.style.width = `${kRes.guard}%`
        const gTip = card.querySelector('.cr-guard-turn-tip')
        if (gTip) {
          gTip.textContent = kRes.readyForUlt
            ? `♥ 已揉进顺从区！快点【3 绝顶大招】脱去${kRes.garment}`
            : `🖐 来回滑动揉进 ≤25% 脱去${kRes.garment}`
        }
        const kNum = card.querySelector('.cr-knead-guard-num')
        if (kNum) kNum.textContent = `${kRes.guard}%`
        const kOv = card.querySelector('.cr-knead-overlay')
        if (kOv) {
          kOv.classList.toggle('is-sweet-ready', kRes.readyForUlt)
          const hl = kOv.querySelector('.cr-knead-headline')
          if (hl) hl.textContent = kRes.readyForUlt ? `【${kRes.garment}】已揉松！` : `按住或来回滑动揉捏【${kRes.garment}】`
          const sub = kOv.querySelector('.cr-knead-sub')
          if (sub) {
            sub.innerHTML = `防备心 <b class="cr-knead-guard-num">${kRes.guard}%</b> ${kRes.readyForUlt ? '· 已进 ≤25% 顺从褪衣区间！' : '→ 滑进 ≤25% 即可接大招脱衣'}`
          }
          const tapBtn = kOv.querySelector('.cr-knead-tap-btn')
          if (tapBtn) tapBtn.classList.toggle('is-hidden', kRes.readyForUlt)
          const ultCta = kOv.querySelector('.cr-knead-ult-btn')
          if (ultCta) ultCta.classList.toggle('is-hidden', !kRes.readyForUlt)
        }
      }

      const actor = b.allies[b.activeIdx] || b.allies[0]
      if (actor) {
        const allyCard = screenEl.querySelectorAll('.cr-ally-unit')[b.activeIdx]
        if (allyCard) {
          const lFill = allyCard.querySelector('.cr-lbar i')
          const lTxt = allyCard.querySelector('.cr-lbar span')
          if (lFill) lFill.style.width = `${actor.lust}%`
          if (lTxt) lTxt.textContent = `绯欲 ${actor.lust}%${actor.lust >= 100 ? ' · MAX' : ''}`
        }
        const ultBtn = screenEl.querySelector('.cr-command-dock .cr-sk-btn.is-ult')
        if (ultBtn && kRes.readyForUlt) {
          ultBtn.disabled = false
          ultBtn.classList.add('is-ready', 'is-strip-finisher')
          const ring = ultBtn.querySelector('.cr-ult-ring')
          if (ring) {
            ring.classList.add('is-full')
            const prog = ring.querySelectorAll('circle')[1]
            if (prog) {
              prog.setAttribute('stroke', '#ffe494')
              prog.setAttribute('stroke-dashoffset', '0.0')
            }
          }
          const top = ultBtn.querySelector('.cr-sk-top')
          if (top) top.innerHTML = `<b>👗 脱下${kRes.garment} · ${actor.hero.ult.name}</b><em>立即脱衣!</em>`
          const sm = ultBtn.querySelector('.cr-sk-body small')
          if (sm) sm.textContent = `揉捏顺从达成 · 缓慢剥落【${kRes.garment}】！`
        }
      }

      if (b.coachCue) {
        const banner = screenEl.querySelector('.cr-coach-banner')
        if (banner) {
          banner.className = `cr-coach-banner is-card-speech tone-${b.coachCue.kind || 'knead'}`
          const cueSlot = b.allies.findIndex((al) => al.id === b.coachCue.heroId && al.alive)
          const slotIdx = cueSlot >= 0 ? cueSlot : b.activeIdx >= 0 ? b.activeIdx : 0
          const tailPct = b.allies.length <= 1 ? 50 : b.allies.length === 2 ? (slotIdx <= 0 ? 26 : 74) : slotIdx <= 0 ? 16.5 : slotIdx === 1 ? 50 : 83.5
          banner.style.setProperty('--tail-x', `${tailPct}%`)
          const p = banner.querySelector('p')
          if (p) p.textContent = b.coachCue.text
        }
      }
    }

    function applyKneadStep(pxDist, clientX, clientY, dx = 0, dy = 0) {
      if (!battle || battle.phase !== 'play' || !battle.kneadState?.active || activeCutin) return
      const eIdx = battle.kneadState.enemyIdx
      const doll = root.querySelector(`.cr-enemy-card[data-eidx="${eIdx}"] .cr-layered-strip-doll`)
      if (doll) {
        const jx = Math.max(-7, Math.min(7, dx * 0.28 || (Math.random() - 0.5) * 8)).toFixed(1)
        const jy = Math.max(-5, Math.min(5, dy * 0.22 || -3)).toFixed(1)
        doll.style.setProperty('--kdx', `${jx}px`)
        doll.style.setProperty('--kdy', `${jy}px`)
        clearTimeout(doll._kResetTid)
        doll._kResetTid = setTimeout(() => {
          doll.style.setProperty('--kdx', '0px')
          doll.style.setProperty('--kdy', '0px')
        }, 160)
      }
      if (ensureFxCanvas() && Number.isFinite(clientX) && Number.isFinite(clientY)) {
        for (let i = 0; i < 3; i++) {
          pushParticle({
            shape: i === 0 ? 'heart' : 'petal',
            x: clientX + (Math.random() - 0.5) * 26,
            y: clientY + (Math.random() - 0.5) * 22,
            vx: (Math.random() - 0.5) * 75,
            vy: -(55 + Math.random() * 85),
            gy: -15,
            drag: 0.96,
            sway: 26,
            phase: Math.random() * 6.28,
            size: i === 0 ? 10 + Math.random() * 4 : 7 + Math.random() * 4,
            shrink: true,
            color: i % 2 === 0 ? '#ff64a6' : '#ffe29a',
            age: 0,
            life: 0.48 + Math.random() * 0.24,
          })
        }
        kickParticleLoop()
      }

      kneadTravel += pxDist
      if (pxDist < 999 && kneadTravel < 28) return
      const steps = pxDist >= 999 ? 2 : Math.min(3, Math.floor(kneadTravel / 28))
      kneadTravel = pxDist >= 999 ? 0 : kneadTravel % 28
      const kRes = kneadBossPart(battle, steps * 5)
      if (!kRes.ok) return
      patchKneadDOM(kRes)
      triggerPortraitFlutter(`boss-${eIdx}`, 'flutter')

      const nowTs = Date.now()
      const foe = battle.enemies[eIdx]
      const voiceId = foe?.bossHero?.id || battle.allies[0]?.id || 18
      if (kRes.justReachedSweetSpot) {
        lastKneadMoanTs = nowTs
        playHeartbeat(st, true)
        playEroticSfx(st, asset, 'erotic_strip_gasp.mp3', voiceId, 0)
      } else if (nowTs - lastKneadMoanTs > 620) {
        lastKneadMoanTs = nowTs
        const pool = ['erotic_caress.mp3', 'erotic_lick.mp3', 'erotic_kiss.mp3']
        playEroticSfx(st, asset, pool[kRes.strokes % pool.length], voiceId, 0)
      }
    }

    function patchTeaseAllyDOM(allyIdx) {
      const unitCard = root.querySelectorAll('.cr-ally-unit')[allyIdx]
      const artBox = unitCard?.querySelector('.cr-unit-art')
      const a = battle?.allies?.[allyIdx]
      if (!unitCard || !artBox || !a) {
        render()
        return
      }
      unitCard.classList.remove('is-jiggling')
      void unitCard.offsetWidth
      unitCard.classList.add('is-jiggling')
      triggerPortraitFlutter(`ally-${allyIdx}`, 'flutter')
      const banner = root.querySelector('.cr-coach-banner.is-card-speech')
      if (banner && battle) {
        const total = battle.allies.length
        const tailPct = total <= 1 ? 50 : total === 2 ? (allyIdx <= 0 ? 26 : 74) : allyIdx <= 0 ? 16.5 : allyIdx === 1 ? 50 : 83.5
        banner.className = 'cr-coach-banner is-card-speech tone-blush'
        banner.style.setProperty('--tail-x', `${tailPct}%`)
        banner.style.setProperty('--sp-c', (ELEM_META[a.hero.element] || ELEM_META.火).color)
        const p = banner.querySelector('p')
        if (p) p.textContent = a.moan || a.hero.whisper
        const vBtn = banner.querySelector('.cr-cb-voice')
        if (vBtn) vBtn.dataset.val = String(a.hero.id)
      }
    }

    function patchHaremTouchDOM(h, prevTier2 = false, prevTier3 = false) {
      if (!h) {
        render()
        return
      }
      const bond = heroBond(st, cs, h.id)
      const tier1 = bond >= 3
      const tier2 = isStripUnlocked(st, cs, h)
      const vStage = videoStageForHero(h.id)
      const tier3 = bond >= 20 || !!(vStage?.unlockVideo && cs.videos.includes(vStage.unlockVideo.key))
      if (tier2 !== prevTier2 || tier3 !== prevTier3) {
        render()
        return
      }
      const showStrip = !!(h.stripArt && haremStripped)
      const targetSrc = artOf(h.id, showStrip)

      const theater = root.querySelector('.cr-boudoir-theater')
      if (haremFullscreen && theater) {
        const pleasure = Math.min(100, pleasureByHero[h.id] || 0)
        const pStage = pleasure >= 80 ? 3 : pleasure >= 40 ? 2 : 1
        const pLabel = pStage === 3 ? '三阶 · 潮红绝顶 ♥' : pStage === 2 ? '二阶 · 娇喘濡湿' : '一阶 · 微醺耳热'
        const blushAlpha = (0.14 + (pleasure / 100) * 0.56).toFixed(2)
        const sweatAlpha = pleasure >= 35 ? Math.min(0.95, (pleasure - 25) / 72).toFixed(2) : '0'
        theater.classList.remove('stage-1', 'stage-2', 'stage-3')
        theater.classList.add(`stage-${pStage}`)
        const bondEm = theater.querySelector('.cr-bt-top h3 em')
        if (bondEm) bondEm.textContent = `好感 ♥ ${bond}`
        const stripBtn = theater.querySelector('[data-cr="toggle-strip"]')
        if (stripBtn) {
          stripBtn.classList.toggle('gold', showStrip)
          stripBtn.textContent = `👗 ${showStrip ? '切回盛装' : '褪衣CG'}`
        }
        const fig = theater.querySelector('.cr-bt-figure')
        if (fig) {
          fig.classList.toggle('is-strip', showStrip)
          fig.classList.toggle('is-climax', pStage === 3)
          fig.classList.toggle('is-aroused', pStage === 2)
          fig.style.setProperty('--blush-alpha', blushAlpha)
          fig.style.setProperty('--sweat-alpha', sweatAlpha)
          const img = fig.querySelector('img')
          if (img && img.getAttribute('src') !== targetSrc) img.setAttribute('src', targetSrc)
          const bCvs = fig.querySelector('.cr-blink-canvas')
          if (bCvs) {
            bCvs.setAttribute('data-blink-key', showStrip && h.stripArt ? h.stripArt : 'asset' + h.id + '.webp')
            bCvs.setAttribute('data-blink-mood', pStage >= 2 ? 'aroused' : 'idle')
          }
        }
        const pBar = theater.querySelector('.cr-bt-pleasure')
        if (pBar) pBar.setAttribute('aria-valuenow', String(pleasure))
        const pHeadB = theater.querySelector('.cr-btp-head b')
        if (pHeadB) pHeadB.textContent = `♥ 快感 ${pleasure}%`
        const pHeadSp = theater.querySelector('.cr-btp-head span')
        if (pHeadSp) {
          pHeadSp.textContent = `${pLabel}${pStage === 3 ? ' · 绝顶好感 +2' : ''}`
        }
        const pFill = theater.querySelector('.cr-btp-track i')
        if (pFill) pFill.style.width = `${pleasure}%`
        const whisperP = theater.querySelector('.cr-bt-whisper p')
        if (whisperP) whisperP.textContent = haremTouchQuote || h.boudoirLine
      }

      const detail = root.querySelector('.is-genshin-harem, .cr-harem-detail')
      if (detail) {
        const pleasure = Math.min(100, pleasureByHero[h.id] || 0)
        const pStage = pleasure >= 80 ? 3 : pleasure >= 40 ? 2 : 1
        const blushAlpha = (0.12 + (pleasure / 100) * 0.54).toFixed(2)
        const sweatAlpha = pleasure >= 35 ? Math.min(0.92, (pleasure - 25) / 72).toFixed(2) : '0'
        const artBox = detail.querySelector('.cr-gh-figure, .cr-hd-art')
        if (artBox) {
          artBox.classList.toggle('is-strip', showStrip)
          artBox.classList.toggle('is-climax', pStage === 3)
          artBox.classList.toggle('is-aroused', pStage === 2)
          artBox.style.setProperty('--blush-alpha', blushAlpha)
          artBox.style.setProperty('--sweat-alpha', sweatAlpha)
          const img = artBox.querySelector('img')
          if (img && img.getAttribute('src') !== targetSrc) img.setAttribute('src', targetSrc)
          const bCvs = artBox.querySelector('.cr-blink-canvas')
          if (bCvs) {
            bCvs.setAttribute('data-blink-key', showStrip && h.stripArt ? h.stripArt : 'asset' + h.id + '.webp')
            bCvs.setAttribute('data-blink-mood', pStage >= 2 ? 'aroused' : 'idle')
          }
        }
        const echoImg = detail.querySelector('.cr-gh-bg-echo img')
        if (echoImg && echoImg.getAttribute('src') !== targetSrc) echoImg.setAttribute('src', targetSrc)
        const pVal = detail.querySelector('.cr-hd-pleasure-val')
        if (pVal) pVal.textContent = `${pleasure}%`
        const poseBtn = detail.querySelector('.cr-gh-pose-btn, .cr-pose-btn')
        if (poseBtn) {
          poseBtn.classList.toggle('is-strip-on', showStrip)
          poseBtn.textContent = `👗 ${showStrip ? '切回战斗盛装' : tier2 ? '切换闺房褪衣CG' : '试览闺房褪衣CG'}`
        }
        const bVal = detail.querySelector('.cr-hd-bond-val')
        if (bVal) bVal.textContent = String(bond)
        const bFill = detail.querySelector('.cr-hd-bond-fill')
        if (bFill) bFill.style.width = `${Math.min(100, Math.round((bond / 20) * 100))}%`
        const step1 = detail.querySelector('.cr-ibc-steps .cr-im-step:first-child')
        if (step1) {
          step1.classList.toggle('is-on', tier1)
          const sb = step1.querySelector('b')
          if (sb) sb.textContent = `${tier1 ? '✦' : '①'} ♥3`
        }
        const goalEl = detail.querySelector('.cr-hd-bond-goal')
        if (goalEl) {
          goalEl.textContent = !tier1
            ? `再升 ${Math.max(1, 3 - bond)} 点好感解锁【微醺深触喘息】`
            : !tier2
              ? `再升 ${Math.max(1, 10 - bond)} 点好感解锁【${h.stripArt ? '闺房褪衣常驻' : '战场绯红微醺态'}】`
              : !tier3
                ? `再升 ${Math.max(1, 20 - bond)} 点好感解锁【专属侍寝视频】`
                : '✦ 三阶闺房亲密特权已全部解锁'
        }
        const bwLabel = detail.querySelector('.cr-bw-label')
        if (bwLabel) {
          bwLabel.textContent = haremTouchQuote
            ? tier1
              ? '♥ 微醺深触反馈'
              : '♥ 敏感带反馈'
            : '🌙 闺房私语'
        }
        const bwQuote = detail.querySelector('.cr-bw-quote')
        if (bwQuote) bwQuote.textContent = haremTouchQuote || h.boudoirLine
      }
    }
    let blinkRaf = 0, blinkSleep = 0, blinkDisposed = false
    const blinkActors = new Map()

    function evalBlinkLid(mode, elapsed) {
      if (mode === 'flutter') {
        if (elapsed < 56) return smooth01(0, 56, elapsed)
        if (elapsed < 138) return 1 - 0.74 * smooth01(56, 138, elapsed)
        if (elapsed < 205) return 0.26 + 0.74 * smooth01(138, 205, elapsed)
        if (elapsed < 238) return 1
        if (elapsed < 335) return 1 - 0.62 * smooth01(238, 335, elapsed)
        if (elapsed < 545) return 0.38 * (1 - smooth01(335, 545, elapsed))
        return 0
      }
      return window.StarBlink.beat(elapsed >= 290 && mode === 'double' ? elapsed-290 : elapsed)
    }

    function blinkDurationOf(mode) {
      return mode === 'flutter' ? 545 : mode === 'double' ? 514 : 224
    }

    function nextBlinkGap(mood) {
      if (mood === 'shy') return 1100 + Math.random() * 1150
      if (mood === 'aroused') return 1550 + Math.random() * 1450
      return 2300 + Math.random() * 2450
    }

    function triggerPortraitFlutter(unitId, mode = 'flutter') {
      const now = typeof performance !== 'undefined' ? performance.now() : Date.now()
      let stActor = blinkActors.get(unitId)
      if (!stActor) {
        stActor = { mode: null, startAt: 0, dur: 0, nextAt: now + 1800, wasOpen: true, dirty: null }
        blinkActors.set(unitId, stActor)
      }
      if (stActor.mode === 'flutter' && now - stActor.startAt < 180) return
      stActor.mode = mode
      stActor.startAt = now
      stActor.dur = blinkDurationOf(mode)
      stActor.nextAt = now + stActor.dur + nextBlinkGap('shy')
      kickLiveBlinks()
    }

    // The shell shares the artwork's CSS animation. Rasterise only the eye patch,
    // including on Retina screens, with the containing image's crop and alignment.
    function drawCanvasBlink(shell, actor, lid) {
      const key = shell.dataset.blinkKey
      const entry = eyelids(key)
      const layer = shell.firstElementChild
      const parent = shell.parentElement
      if (!layer || !parent) return
      if (!entry || lid <= .02) {
        layer.hidden = true
        actor.wasOpen = true
        return
      }
      const isDoll = parent.classList.contains('cr-layered-strip-doll')
      const img = parent.querySelector(isDoll ? (key.startsWith('strip_pose_') ? '.cr-doll-under' : '.part-head') : 'img')
      const sheet = entry.length === 7 ? null : window.StarBlink.frames(asset)
      if (!img?.complete || !img.naturalWidth || (sheet && !sheet.naturalWidth)) {
        layer.hidden = true
        return
      }
      const [iw, ih, x, y, w, h] = entry
      const cw = shell.clientWidth, ch = shell.clientHeight
      if (!cw || !ch) return
      if (layer.width !== w || layer.height !== h) {
        layer.width = w
        layer.height = h
      }
      const ctx = layer.getContext('2d')
      if (!ctx) return
      const fit = shell.dataset.blinkFit
      const sx = cw / iw, sy = ch / ih
      const s = fit === 'contain' ? Math.min(sx,sy) : fit === 'fill' ? 0 : Math.max(sx,sy)
      const dx = (cw-iw*(s||sx))*.5+x*(s||sx)
      const dy = (ch-ih*(s||sy))*(fit === 'contain' ? .5 : shell.dataset.blinkUnit?.startsWith('ally-') ? .08 : .18)+y*(s||sy)
      layer.style.cssText = 'position:absolute;left:'+dx+'px;top:'+dy+'px;width:'+w*(s||sx)+'px;height:'+h*(s||sy)+'px'
      ctx.clearRect(0,0,w,h)
      window.StarBlink.stamp(ctx,sheet,entry,lid,0,0,w,h)
      layer.hidden = false
      actor.wasOpen = false
    }

    function stepLiveBlinks(now) {
      blinkRaf = 0
      if (!root.isConnected) return
      if (typeof document !== 'undefined' && document.hidden) return
      const canvases = root.querySelectorAll('.cr-blink-canvas')
      if (!canvases.length) return
      let due = Infinity
      canvases.forEach((cvs, idx) => {
        const unitId = cvs.getAttribute('data-blink-unit') || `u-${idx}`
        const mood = cvs.getAttribute('data-blink-mood') || 'idle'
        let stActor = blinkActors.get(unitId)
        if (!stActor) {
          stActor = {
            mode: null,
            startAt: 0,
            dur: 0,
            nextAt: now + 420 + idx * 480 + Math.random() * 520,
            wasOpen: true,
          }
          blinkActors.set(unitId, stActor)
        }
        let lid = 0
        if (stActor.mode) {
          const elp = now - stActor.startAt
          if (elp >= stActor.dur) {
            stActor.mode = null
            stActor.nextAt = now + nextBlinkGap(mood)
            lid = 0
          } else {
            lid = evalBlinkLid(stActor.mode, elp)
          }
        } else if (now >= stActor.nextAt) {
          const roll = Math.random()
          const picked = mood === 'shy'
            ? roll < 0.34 ? 'flutter' : roll < 0.62 ? 'double' : 'single'
            : mood === 'aroused'
              ? roll < 0.38 ? 'double' : 'single'
              : roll < 0.12 ? 'double' : 'single'
          stActor.mode = picked
          stActor.startAt = now
          stActor.dur = blinkDurationOf(picked)
          lid = evalBlinkLid(picked, 0)
        }
        if (lid > .02 || !stActor.wasOpen) drawCanvasBlink(cvs, stActor, lid)
        due = Math.min(due, stActor.mode ? now : stActor.nextAt)
      })
      if (due-now > 28) blinkSleep = setTimeout(kickLiveBlinks, due-now-12)
      else blinkRaf = requestAnimationFrame(stepLiveBlinks)
    }

    function kickLiveBlinks() {
      clearTimeout(blinkSleep)
      if (blinkDisposed || blinkRaf || !window.StarBlink || typeof requestAnimationFrame !== 'function') return
      if (document.hidden || !root.isConnected || !root.querySelector('.cr-blink-canvas')) return
      if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
      window.StarBlink.frames(asset)
      blinkRaf = requestAnimationFrame(stepLiveBlinks)
    }
    function onBlinkVisibility() {
      clearTimeout(blinkSleep)
      if (blinkRaf) cancelAnimationFrame(blinkRaf)
      blinkRaf = 0
      if (!document.hidden) {
        // A throttled tab may have missed several deadlines. Stagger the next
        // blinks instead of having the entire party close its eyes at once.
        blinkActors.clear()
        root.querySelectorAll('.cr-blink-canvas canvas').forEach(c => { c.hidden = true })
        kickLiveBlinks()
      }
    }
    document.addEventListener('visibilitychange', onBlinkVisibility)

    function render() {
      activePreviewKey = null
      if (shouldBootOnboarding(st)) tab = 'onboarding'
      else if (tab === 'onboarding') tab = 'stages'
      if (tab !== 'battle' && battle && battle.phase !== 'play') battle = null
      const inOnboarding = tab === 'onboarding'
      const inCombatTheater = tab === 'battle' && !!battle
      root.classList.toggle('is-in-battle', inCombatTheater)
      root.classList.toggle('is-in-onboarding', inOnboarding)
      root.classList.toggle('is-lite-fx', !!cs.liteFx)
      if (typeof document !== 'undefined') {
        document.body.classList.toggle('is-combat-theater', inCombatTheater)
        document.body.classList.toggle('is-lite-fx', !!cs.liteFx)
      }
      root.innerHTML = `
        ${inOnboarding ? '' : `<div class="cr-subnav" role="tablist" aria-label="主线讨伐导航">
          <button type="button" role="tab" aria-selected="${tab === 'stages'}" class="${tab === 'stages' ? 'on' : ''}" data-cr="tab" data-val="stages">${crSvg('swords', 14)}<span>主线讨伐</span><em>${cs.cleared.length}/12</em></button>
          ${battle ? `<button type="button" role="tab" aria-selected="${tab === 'battle'}" class="${tab === 'battle' ? 'on' : ''}" data-cr="tab" data-val="battle">${crSvg('flame', 14)}<span>激战中</span><em>${battle.stage.code}</em></button>` : ''}
          <button type="button" role="tab" aria-selected="${tab === 'squad'}" class="${tab === 'squad' ? 'on' : ''}" data-cr="tab" data-val="squad">${crSvg('crown', 14)}<span>出战编队</span><em>${cs.squad.length}/3</em></button>
          <button type="button" role="tab" aria-selected="${tab === 'gacha'}" class="${tab === 'gacha' ? 'on' : ''}" data-cr="tab" data-val="gacha">${crSvg('sparkle', 14)}<span>契约召唤</span><em>${st.pool.tickets}封</em></button>
          <button type="button" role="tab" aria-selected="${tab === 'harem'}" class="${tab === 'harem' ? 'on' : ''}" data-cr="tab" data-val="harem">${crSvg('heart', 14)}<span>后宫侍寝</span><em>${allOwnedIds(st, cs).length}/20</em></button>
          <button type="button" role="tab" aria-selected="${tab === 'gallery'}" class="${tab === 'gallery' ? 'on' : ''}" data-cr="tab" data-val="gallery">${crSvg('cinema', 14)}<span>春宵回想</span><em>${cs.outfits.length}CG · ${cs.videos.length}幕</em></button>
          <button type="button" class="cr-lite-toggle ${cs.liteFx ? 'on' : ''}" data-cr="toggle-lite-fx" aria-pressed="${!!cs.liteFx}" title="顺滑模式：暂停后台常驻呼吸与毛玻璃重绘，显著降低多图发热与卡顿"><span>🍃 ${cs.liteFx ? '顺滑已开' : '顺滑模式'}</span></button>
        </div>`}
        <div class="cr-body">
          ${inOnboarding ? renderOnboarding() : tab === 'battle' && battle ? renderBattle() : tab === 'squad' ? renderSquad() : tab === 'gacha' ? renderGacha() : tab === 'harem' ? renderHarem() : tab === 'gallery' ? renderGallery() : renderStages()}
        </div>
        ${renderPreludeOverlay()}
        ${renderSurrenderOverlay()}
        ${renderTrystOverlay()}
        ${renderGachaCeremonyModal()}
        ${renderFullscreenBoudoir()}
        ${renderVideoOverlay()}
        ${renderRelicPickerOverlay()}
        ${renderGuideOverlay()}`
      if (parryState) {
        const button = root.querySelector('.cr-parry-btn')
        if (button) syncParryHeart(button, parryState)
      }
      kickLiveBlinks()
    }

    function triggerHaremBodyTouch(hid, zone = 'chest', clientX = NaN, clientY = NaN) {
      const h = heroById(Number(hid))
      if (!h) return
      const prevT2 = isStripUnlocked(st, cs, h)
      const vStg0 = videoStageForHero(h.id)
      const prevT3 = heroBond(st, cs, h.id) >= 20 || !!(vStg0?.unlockVideo && cs.videos.includes(vStg0.unlockVideo.key))
      const prevP = pleasureByHero[h.id] || 0
      const gainP = zone === 'chest' ? 28 : zone === 'legs' ? 24 : 22
      const nextP = prevP >= 100 ? 36 + Math.floor(gainP * 0.5) : Math.min(100, prevP + gainP)
      pleasureByHero[h.id] = nextP
      const hitClimax = nextP >= 95 && prevP < 95
      if (allOwnedIds(st, cs).includes(h.id)) {
        const gain = relationship(st,cs,h.id,hitClimax?'bonus':'touch')
        addHeroProgress(st,cs,h.id,gain.xp,gain.bond)
        const nowBond = heroBond(st, cs, h.id)
        if (nowBond >= 10 && h.stripArt && !cs.outfits.includes(h.stripArt)) {
          cs.outfits.push(h.stripArt)
        }
        persistBoth()
      }
      const bondNow = heroBond(st, cs, h.id)
      triggerPortraitFlutter(`boudoir-${h.id}`, 'flutter')
      triggerPortraitFlutter(`harem-${h.id}`, 'flutter')
      if (nextP >= 80) {
        haremTouchQuote = climaxLineFor(h)
        if (h.stripArt) haremStripped = true
        playHeartbeat(st, true)
        playEroticSfx(st, asset, hitClimax ? 'erotic_climax.mp3' : `erotic_ult_${h.voiceType}.mp3`, h.id, 0)
      } else if (nextP >= 40) {
        haremTouchQuote = touchLineFor(h, zone, Math.max(3, bondNow))
        if (h.stripArt && zone === 'chest') haremStripped = true
        playHeartbeat(st, zone === 'chest')
        if (zone === 'chest') playHeroMoveEroticSfx(st, asset, h, 'skill')
        else if (zone === 'legs') playEroticSfx(st, asset, 'erotic_lick.mp3', h.id, 0)
        else playEroticSfx(st, asset, 'erotic_caress.mp3', h.id, 0)
      } else {
        haremTouchQuote = touchLineFor(h, zone, bondNow)
        if (h.stripArt && zone === 'chest') haremStripped = true
        playHeartbeat(st, false)
        if (zone === 'chest') playHeroMoveEroticSfx(st, asset, h, 'basic')
        else playEroticSfx(st, asset, 'erotic_kiss.mp3', h.id, 0)
      }
      sfx?.(hitClimax ? 'UR' : 'magic')
      if (!cs.liteFx && Number.isFinite(clientX) && Number.isFinite(clientY) && clientX > 0 && ensureFxCanvas()) {
        for (let i = 0; i < 11; i++) {
          pushParticle({
            shape: i % 2 === 0 ? 'heart' : 'petal',
            x: clientX + (Math.random() - 0.5) * 26,
            y: clientY + (Math.random() - 0.5) * 22,
            vx: (Math.random() - 0.5) * 95,
            vy: -(65 + Math.random() * 105),
            gy: -18,
            drag: 0.96,
            sway: 24,
            phase: Math.random() * 6.28,
            size: i % 2 === 0 ? 11 + Math.random() * 5 : 7 + Math.random() * 4,
            shrink: true,
            color: i % 3 === 0 ? '#ffe498' : '#ff68ab',
            age: 0,
            life: 0.56 + Math.random() * 0.26,
          })
        }
        kickParticleLoop()
      }
      toast?.(
        hitClimax
          ? `♥ ${h.name}达到潮红绝顶（快感 ${nextP}% · 好感 +2 → ♥${bondNow}）：${haremTouchQuote}`
          : `${h.name}娇喘升温（快感 ${nextP}% · 好感 +1 → ♥${bondNow}）：${haremTouchQuote}`,
      )
      patchHaremTouchDOM(h, prevT2, prevT3)
      const imgTarget = root.querySelector('.cr-bt-figure img') || root.querySelector('.cr-gh-portrait') || root.querySelector('.cr-hd-art img')
      imgTarget?.animate?.(
        [
          { transform: 'scale(1)' },
          { transform: 'scale(1.032) translateY(-3px)' },
          { transform: 'scale(.994) translateY(2px)' },
          { transform: 'scale(1)' },
        ],
        { duration: 440 },
      )
    }

    root.onclick = (e) => {
      const btn = e.target.closest('[data-cr]')
      if (!btn) {
        const figBox = e.target.closest('.cr-gh-figure, .cr-bt-figure')
        if (figBox) {
          const rect = figBox.getBoundingClientRect()
          const relY = rect.height > 0 ? (e.clientY - rect.top) / rect.height : 0.4
          const zone = relY < 0.48 ? 'chest' : relY < 0.68 ? 'waist' : 'legs'
          triggerHaremBodyTouch(inspectedHeroId, zone, e.clientX, e.clientY)
        }
        return
      }
      if (btn.disabled) return
      const actKey = btn.dataset.cr
      const val = btn.dataset.val

      if (actKey === 'rates') {
        const r=RATES, {ranks,heroes}=nextOdds(st,cs)
        ctx.showRates?.(`<div class="ec-rates"><h3>基础概率</h3><p>UR ${r.ur}%　 SSR ${r.ssr}%　 SR ${100-r.ur-r.ssr}%</p>
          <div class="ec-next"><b>下一抽</b><span>UR ${ranks.UR}%</span><span>SSR ${ranks.SSR}%</span><span>SR ${ranks.SR}%</span></div>
          <details class="ec-table"><summary>查看下一抽的角色概率</summary><div>${heroes.map(({rank,id,chance})=>
            `<span>${rank} · ${heroById(id).name}<b>${Number(chance.toFixed(3))}%</b></span>`).join('')}</div>
          <small>已计入当前保底和未收录优先。各项取近似值，实际抽取后重新计算。</small></details>
          <h3>保底进度</h3><p>连续 ${r.highLimit-1} 抽没有 SSR 或 UR，下一抽为 SSR 或 UR，UR 概率保持 ${r.ur}%。连续 ${r.urLimit-1} 抽没有 UR，下一抽必得 UR。UR 同时重置两项进度。</p>
          <p>距 SSR 或以上最多 ${r.highLimit-cs.srStreak} 抽，距 UR 最多 ${r.urLimit-cs.noUR} 抽。单抽与十连共享进度。</p>
          <h3>角色选择与试抽</h3><p>确定稀有度后，如果还有未收录的同级伙伴，有 ${r.newBias*100}% 的机会仅从她们中等概率选择，其余情况从同级全员中等概率选择。</p>
          <p>新手与正式卡池概率相同。每次试抽从当前保底开始，不消耗契约信，也不改变正式进度。</p></div>`)
        return
      }
      if (actKey === 'preview-starter') {
        const hid = Number(val)
        const h = heroById(hid)
        if (!h) return
        playHeartbeat(st, false)
        playHeroMoveEroticSfx(st, asset, h, 'skill')
        toast?.(`🔊 ${h.full}（${h.personaTag}）：${h.whisper}`)
        return
      }
      if (actKey === 'pick-starter') {
        const hid = Number(val)
        const pickRes = pickStarterCompanion(st, cs, hid)
        if (!pickRes.ok) return toast?.(pickRes.reason)
        inspectedHeroId = hid
        persistBoth()
        ctx.refreshBar?.()
        playHeartbeat(st, true)
        playEroticSfx(st, asset, 'erotic_kiss.mp3', hid, 0)
        toast?.(`♥ 已与「${pickRes.hero.full}」缔结初契！1v1 首战立即开启！`)
        startStage(1, false, null)
        return
      }
      if (actKey === 'harem-subtab') {
        const nextSub = ['intimate', 'combat', 'skills'].includes(val) ? val : 'intimate'
        if (haremSubTab === nextSub) return
        const rail = root.querySelector('.cr-gh-avatars')
        if (rail) haremAvatarScrollLeft = rail.scrollLeft
        haremSubTab = nextSub
        sfx?.('tap')
        render()
        const newRail = root.querySelector('.cr-gh-avatars')
        if (newRail) newRail.scrollLeft = haremAvatarScrollLeft
        if (!cs.liteFx) {
          root.querySelector('.cr-gh-panel-body')?.animate?.(
            [
              { opacity: 0.2, transform: 'translateY(8px)' },
              { opacity: 1, transform: 'translateY(0)' },
            ],
            { duration: 190, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
          )
        }
        return
      }
      if (actKey === 'step-harem') {
        stepHaremHero(Number(val) || 1)
        return
      }
      if (actKey === 'toggle-harem-drawer') {
        const rail = root.querySelector('.cr-gh-avatars')
        if (rail) haremAvatarScrollLeft = rail.scrollLeft
        showHaremDrawer = !showHaremDrawer
        sfx?.('tap')
        render()
        const newRail = root.querySelector('.cr-gh-avatars')
        if (newRail) newRail.scrollLeft = haremAvatarScrollLeft
        return
      }
      if (actKey === 'gallery-tab') {
        if (['videos', 'cgs', 'stories', 'bestiary'].includes(val)) {
          galleryTab = val
          sfx?.('tap')
          render()
        }
        return
      }
      if (actKey === 'toggle-pool-preview') {
        showPoolPreview = !showPoolPreview
        sfx?.('tap')
        render()
        return
      }
      if (actKey === 'select-chapter') {
        selectedChapter = Number(val) || 1
        showAbyssPanel = false
        sfx?.('tap')
        render()
        return
      }
      if (actKey === 'toggle-abyss-panel') {
        showAbyssPanel = !showAbyssPanel
        sfx?.('tap')
        render()
        return
      }
      if (actKey === 'select-part') {
        e.stopPropagation()
        if (!battle || battle.phase !== 'play' || battle.kneadState?.active) return
        const [eIdxRaw, partKey] = String(val || '').split(':')
        const eIdx = Number(eIdxRaw)
        if (selectBodyPart(battle, partKey, eIdx)) {
          const foe = battle.enemies[eIdx]
          const gName = foe?.garmentNames?.[partKey] || '衣衫'
          sfx?.('tap')
          if (foe?.guardedPart === partKey) {
            toast?.(`⚠️ 她正用手护羞遮挡【${gName}】！强攻会被反击穿回衣服，建议先攻其他部位！`)
          } else {
            toast?.(`🎯 已锁定【${gName}】！快出招削减她的防备心吧！`)
          }
          patchBattleLightweightControls()
        }
        return
      }
      if (actKey === 'knead-tap') {
        e.stopPropagation()
        const rect = btn.getBoundingClientRect()
        applyKneadStep(1200, rect.left + rect.width * 0.5, rect.top - 24)
        return
      }
      if (actKey === 'replay-coach-voice') {
        e.stopPropagation()
        const ch = heroById(Number(val) || battle?.coachCue?.heroId || cs.squad[0] || 18) || ROSTER[0]
        playEroticSfx(st, asset, 'erotic_caress.mp3', ch.id, 0)
        return
      }
      if (actKey === 'tab') {
        tab = val
        if (tab !== 'battle') {
          if (battle && battle.phase !== 'play') battle = null
          clearTimeout(autoTimer)
          clearTimeout(introTimer)
          clearTimeout(parryTimer)
          clearTimeout(orbTimer)
          parryState = null
          activeOrb = null
          battleIntro = null
          clearFxTimers()
          clearParticles()
        }
        sfx?.('tap')
        render()
        scheduleAutoIfNeeded()
        return
      }
      if (actKey === 'skip-intro') {
        clearTimeout(introTimer)
        battleIntro = null
        const introEl = root.querySelector('.cr-battle-intro')
        if (introEl) introEl.remove()
        scheduleAutoIfNeeded()
        return
      }
      if (actKey === 'start-stage') {
        launchStageWithStoryCheck(Number(val), false)
        return
      }
      if (actKey === 'start-abyss') {
        startStage(99, false, null)
        return
      }
      if (actKey === 'toggle-hard-mode') {
        cs.hardMode = !cs.hardMode
        saveState(cs)
        sfx?.(cs.hardMode ? 'weapon1' : 'tap')
        toast?.(cs.hardMode ? '🔥 已开启【炼狱死斗】难度：敌军等级压制+2 & 魔障强化，胜利额外掉落 +1 催情绯香与 +50% 经验！' : '已切回标准动态讨伐难度')
        render()
        return
      }
      if (actKey === 'story-stage') {
        launchStageWithStoryCheck(Number(val), true)
        return
      }
      if (actKey === 'replay-stage-fast') {
        startStage(Number(val), false, null)
        return
      }
      if (actKey === 'prelude-go') {
        const [sidRaw, buffKey] = String(val).split(':')
        const buff = buffKey === 'none' ? null : buffKey
        if (buff === 'lust') {
          playHeartbeat(st, true)
          playEroticSfx(st, asset, 'erotic_kiss.mp3', cs.squad[0] || 1, 0)
        } else if (buff === 'shred') {
          playEroticSfx(st, asset, 'erotic_skill_3.mp3', 9, 0)
        }
        startStage(Number(sidRaw), false, buff)
        return
      }
      if (actKey === 'open-surrender') {
        const stg = stageById(Number(val))
        if (stg?.surrender) {
          activeSurrender = { stage: stg, pickedIdx: null }
          const bHero = heroById(stg.bossHeroId)
          playHeartbeat(st, true)
          playEroticSfx(st, asset, 'erotic_strip_gasp.mp3', bHero?.id || 0, 0)
          sfx?.('magic')
          render()
        }
        return
      }
      if (actKey === 'surrender-pick') {
        if (!activeSurrender) return
        const idx = Number(val)
        activeSurrender.pickedIdx = idx
        const stg = activeSurrender.stage
        const bossId = stg.bossHeroId
        const bHero = heroById(bossId)
        if (!cs.tamedBosses.includes(stg.id)) {
          cs.tamedBosses.push(stg.id)
          if (bossId) {
            const gain=relationship(st,cs,bossId,'story')
            addHeroProgress(st,cs,bossId,gain.xp,gain.bond)
          }
          if (bHero?.stripArt && !cs.outfits.includes(bHero.stripArt)) cs.outfits.push(bHero.stripArt)
          persistBoth()
        }
        playHeartbeat(st, true)
        playEroticSfx(st, asset, idx === 0 ? 'erotic_climax.mp3' : `erotic_ult_${bHero?.voiceType || 1}.mp3`, bHero?.id || 0, 0)
        sfx?.('UR')
        render()
        return
      }
      if (actKey === 'surrender-to-video') {
        const stg = stageById(Number(val))
        activeSurrender = null
        if (stg?.unlockVideo) {
          activeVideoModal = stg.unlockVideo
          sfx?.('magic')
        }
        render()
        return
      }
      if (actKey === 'close-surrender') {
        activeSurrender = null
        render()
        return
      }
      if (actKey === 'open-tryst') {
        const hid = Number(val)
        const h = heroById(hid)
        if (!h || !trystForHero(hid)) return
        if (!allOwnedIds(st, cs).includes(hid)) {
          toast?.(`请先在「二十群芳召唤」或关卡中结契「${h.full}」，即可开启她的专属闺房侍寝小剧场！`)
          return
        }
        activeTryst = { heroId: hid, pickedIdx: null, firstClear: false }
        playHeartbeat(st, false)
        playEroticSfx(st, asset, 'erotic_kiss.mp3', hid, 0)
        sfx?.('magic')
        render()
        return
      }
      if (actKey === 'tryst-pick') {
        if (!activeTryst) return
        const idx = Number(val)
        const h = heroById(activeTryst.heroId)
        const res = pickHeroTryst(st, cs, activeTryst.heroId, idx)
        if (!res.ok) return
        activeTryst.pickedIdx = res.choiceIdx
        activeTryst.firstClear = activeTryst.firstClear || res.firstClear
        haremTouchQuote = res.reply
        if (h?.stripArt) haremStripped = true
        if (res.firstClear) persistBoth()
        playHeartbeat(st, true)
        playEroticSfx(st, asset, idx === 0 ? `erotic_ult_${h?.voiceType || 1}.mp3` : 'erotic_climax.mp3', h?.id || 0, 0)
        sfx?.('UR')
        render()
        return
      }
      if (actKey === 'tryst-to-boudoir' || actKey === 'gallery-boudoir') {
        const hid = Number(val)
        activeTryst = null
        inspectedHeroId = hid
        const h = heroById(hid)
        if (h?.stripArt && isStripUnlocked(st, cs, hid)) haremStripped = true
        else if (actKey === 'tryst-to-boudoir' && h?.stripArt) haremStripped = true
        pleasureByHero[hid] = Math.max(pleasureByHero[hid] || 0, actKey === 'tryst-to-boudoir' ? 55 : 35)
        haremFullscreen = true
        playHeartbeat(st, true)
        if (h) playHeroMoveEroticSfx(st, asset, h, 'basic')
        sfx?.('magic')
        render()
        return
      }
      if (actKey === 'close-tryst') {
        activeTryst = null
        render()
        return
      }
      if (actKey === 'pick-abyss-affix') {
        const af = abyssAffixByKey(String(val))
        cs.abyssAffix = af.key
        saveState(cs)
        sfx?.('tap')
        render()
        return
      }
      if (actKey === 'toggle-guide') {
        showGuideModal = !showGuideModal
        sfx?.('tap')
        render()
        return
      }
      if (actKey === 'close-guide') {
        showGuideModal = false
        sfx?.('tap')
        render()
        return
      }
      if (actKey === 'dismiss-tip') {
        const tipKey = String(val || '')
        cs.seenTips ||= []
        if (tipKey && !cs.seenTips.includes(tipKey)) {
          cs.seenTips.push(tipKey)
          saveState(cs)
        }
        const tipEl = root.querySelector('.cr-tactic-tip-bar')
        if (tipEl) tipEl.remove()
        return
      }
      if (actKey === 'toggle-lite-fx') {
        cs.liteFx = !cs.liteFx
        saveState(cs)
        sfx?.('tap')
        toast?.(cs.liteFx ? '🍃 已开启【顺滑模式】：常驻背景呼吸与毛玻璃重绘已静默，出招 60fps 技能特效保留！' : '✨ 已恢复完整动态呼吸与华丽视觉特效')
        patchLiteFxDOM()
        return
      }
      if (actKey === 'target-enemy') {
        if (!battle || battle.phase !== 'play') return
        if (selectTarget(battle, Number(val))) {
          sfx?.('tap')
          patchBattleLightweightControls()
        }
        return
      }
      if (actKey === 'set-aim') {
        e.stopPropagation()
        if (!battle || battle.phase !== 'play') return
        if (setAimZone(battle, String(val))) {
          sfx?.('tap')
          patchBattleLightweightControls()
        }
        return
      }
      if (actKey === 'cycle-aim') {
        e.stopPropagation()
        if (!battle || battle.phase !== 'play') return
        const curIdx = AIM_ZONES.findIndex((z) => z.key === (battle.aimZone || 'core'))
        const nextZ = AIM_ZONES[(curIdx + 1) % AIM_ZONES.length]
        setAimZone(battle, nextZ.key)
        sfx?.('tap')
        toast?.(`🎯 已切换打击部位：【${nextZ.icon}${nextZ.label}】${nextZ.desc}`)
        patchBattleLightweightControls()
        return
      }
      if (actKey === 'toggle-overdrive') {
        if (!battle || battle.phase !== 'play') return
        const res = toggleOverdrive(battle)
        if (!res.ok) {
          toast?.(res.reason)
          return
        }
        if (res.overdrive) {
          playHeartbeat(st, true)
          playSupportFoley(st, 'shield')
        } else {
          sfx?.('tap')
        }
        patchBattleLightweightControls()
        return
      }
      if (actKey === 'pickup-orb') {
        e.stopPropagation()
        handleOrbPickup(false)
        return
      }
      if (actKey === 'parry-now') {
        e.stopPropagation()
        finishPendingEnemyTurn(true)
        return
      }
      if (actKey === 'cmd-skill') {
        performCommanderMove(val)
        return
      }
      if (actKey === 'caress-ally') {
        e.stopPropagation()
        performCommanderMove('caress', Number(val))
        return
      }
      if (actKey === 'tease-ally') {
        if (!battle || battle.phase !== 'play' || activeCutin) return
        const idx = Number(val)
        const a = battle.allies[idx]
        if (!a || !a.alive) return
        a.jiggle = true
        a.moan = a.hero.whisper
        if (battle._petRound !== battle.round) {
          battle._petRound = battle.round
          a.lust = Math.min(100, (a.lust || 0) + 10)
          if (a.entangled > 0) a.entangled = Math.max(0, a.entangled - 1)
          a.popup = { text: '♥宠幸 +10%绯欲', heal: true }
        }
        playHeroMoveEroticSfx(st, asset, a.hero, 'basic')
        patchTeaseAllyDOM(idx)
        patchBattleLightweightControls()
        return
      }
      if (actKey === 'move') {
        if (autoMode) autoMode = false
        performPlayerMove(val)
        return
      }
      if (actKey === 'toggle-auto') {
        autoMode = !autoMode
        sfx?.('tap')
        render()
        scheduleAutoIfNeeded()
        return
      }
      if (actKey === 'toggle-fast') {
        speedMul = speedMul === 1 ? 2 : speedMul === 2 ? 3 : 1
        sfx?.('tap')
        render()
        return
      }
      if (actKey === 'play-unlocked-video' || actKey === 'replay-video') {
        const stg = stageById(Number(val))
        if (stg?.unlockVideo) {
          activeVideoModal = stg.unlockVideo
          sfx?.('magic')
          render()
        }
        return
      }
      if (actKey === 'play-hero-video') {
        const hid = Number(val)
        const h = heroById(hid)
        const vStage = videoStageForHero(hid)
        const bond = heroBond(st, cs, hid)
        const unlocked = bond >= 20 || (vStage?.unlockVideo && cs.videos.includes(vStage.unlockVideo.key))
        if (!unlocked) {
          toast?.(`赠送催情绯香将「${h?.name || ''}」好感升至 ♥20，或通关 ${vStage?.code} 首领即可解锁该侍寝视频！`)
          return
        }
        if (vStage?.unlockVideo) {
          activeVideoModal = vStage.unlockVideo
          playHeartbeat(st, true)
          sfx?.('magic')
          render()
        }
        return
      }
      if (actKey === 'close-video') {
        pauseModalVideos()
        activeVideoModal = null
        render()
        return
      }
      if (actKey === 'inspect-stripped') {
        inspectedHeroId = Number(val)
        haremStripped = true
        haremTouchQuote = ''
        tab = 'harem'
        playHeartbeat(st, false)
        sfx?.('magic')
        render()
        return
      }
      if (actKey === 'toggle-fullscreen-boudoir') {
        haremFullscreen = !haremFullscreen
        if (haremFullscreen) {
          const h = heroById(inspectedHeroId)
          if (h?.stripArt && isStripUnlocked(st, cs, h)) haremStripped = true
          playHeartbeat(st, false)
        }
        sfx?.('magic')
        render()
        return
      }
      if (actKey === 'gift-incense') {
        const hid = Number(val)
        const res = giftIncense(st, cs, hid)
        if (!res.ok) return toast?.(res.reason)
        const h = heroById(hid)
        if (res.newlyUnlockedArt) haremStripped = true
        haremTouchQuote = touchLineFor(h, 'chest', res.bond)
        persistBoth()
        playHeartbeat(st, true)
        playHeroMoveEroticSfx(st, asset, h, 'ult')
        sfx?.('UR')
        const extraMsg = res.newlyUnlockedVideo
          ? ` · 解锁三阶侍寝视频！`
          : res.newlyUnlockedArt
            ? ` · 解锁二阶闺房褪衣 CG！`
            : ''
        toast?.(`🎁 ${h.full}吸入催情绯香双颊绯红（好感 +5 → ♥${res.bond}${extraMsg}）`)
        render()
        return
      }
      if (actKey === 'toggle-wear-strip') {
        const hid = Number(val)
        const idx = cs.wearStrip.indexOf(hid)
        if (idx >= 0) cs.wearStrip.splice(idx, 1)
        else {
          cs.wearStrip.push(hid)
          haremStripped = true
        }
        saveState(cs)
        playHeartbeat(st, false)
        sfx?.('magic')
        toast?.(cs.wearStrip.includes(hid) ? '已开启常驻闺房褪衣出战！' : '已切回常规盛装出战')
        render()
        return
      }
      if (actKey === 'open-relic-picker') {
        activeRelicPickerHeroId = Number(val)
        sfx?.('tap')
        render()
        return
      }
      if (actKey === 'close-relic-picker' || actKey === 'close-relic-picker-bg') {
        activeRelicPickerHeroId = null
        sfx?.('tap')
        render()
        return
      }
      if (actKey === 'equip-relic-pick') {
        const [hidStr, ridStr] = String(val || '').split(':')
        const hid = Number(hidStr)
        const h = heroById(hid)
        const rid = ridStr || null
        const res = equipRelic(st, cs, hid, rid)
        if (!res.ok) {
          toast?.(`🔒 ${res.reason}`)
          return
        }
        activeRelicPickerHeroId = null
        saveState(cs)
        playHeartbeat(st, false)
        sfx?.('magic')
        toast?.(res.relic ? `💍 已为「${h?.full}」贴身佩戴【${res.relic.icon}${res.relic.name}】（${res.relic.short}）` : `已为「${h?.full}」卸下闺房秘饰`)
        render()
        return
      }
      if (actKey === 'cycle-relic') {
        const hid = Number(val)
        const res = cycleHeroRelic(st, cs, hid)
        if (!res.ok) return toast?.(res.reason)
        saveState(cs)
        playHeartbeat(st, false)
        sfx?.('magic')
        const h = heroById(hid)
        toast?.(res.relic ? `💍 已为「${h?.full}」贴身佩戴【${res.relic.icon}${res.relic.name}】（${res.relic.short}）` : `已为「${h?.full}」卸下闺房秘饰`)
        render()
        return
      }
      if (actKey === 'pick-rack-relic') {
        const relic = relicById(String(val))
        if (!relic) return
        syncUnlockedRelics(st, cs)
        if (!cs.relics.includes(relic.id)) {
          toast?.(`🔒【${relic.icon}${relic.name}】尚未解锁：${relic.unlockHint}（效果：${relic.short}）`)
          return
        }
        // 为出战小队中首个未佩戴该秘饰（优先空槽位，否则轮换领队）的角色直接佩戴
        const emptyTarget = cs.squad.find((sid) => !cs.equippedRelics?.[sid])
        const curWearerEntry = Object.entries(cs.equippedRelics || {}).find(([, rk]) => rk === relic.id)
        const curWearerId = curWearerEntry ? Number(curWearerEntry[0]) : 0
        let targetId = emptyTarget || cs.squad[0] || 1
        if (curWearerId && cs.squad.includes(curWearerId)) {
          const idx = cs.squad.indexOf(curWearerId)
          targetId = cs.squad[(idx + 1) % cs.squad.length]
        }
        equipRelic(st, cs, targetId, relic.id)
        saveState(cs)
        playHeartbeat(st, false)
        sfx?.('magic')
        toast?.(`💍 已将【${relic.icon}${relic.name}】佩戴于「${heroById(targetId)?.full}」（${relic.short}）`)
        render()
        return
      }
      if (actKey === 'auto-squad') {
        autoBestSquad(st, cs)
        saveState(cs)
        sfx?.('magic')
        toast?.('已按战力与续航自动配置最强三人后宫编队！')
        render()
        return
      }
      if (actKey === 'train-up') {
        const hid = Number(val)
        if ((st.pool.tickets || 0) < 1) return toast?.('契约信不足')
        st.pool.tickets--
        addHeroProgress(st, cs, hid, 100, 2)
        persistBoth()
        ctx.refreshBar?.()
        sfx?.('win')
        toast?.(`✦ ${heroById(hid).full}特训升至 Lv.${heroLevel(st, cs, hid)}，生命与攻击大幅提升！`)
        render()
        return
      }
      if (actKey === 'filter') {
        roleFilter = val
        render()
        return
      }
      if (actKey === 'toggle-squad') {
        const hid = Number(val)
        const idx = cs.squad.indexOf(hid)
        if (idx >= 0) {
          if (cs.squad.length <= 1) return toast?.('至少需要保留 1 位伙伴出战')
          cs.squad.splice(idx, 1)
        } else {
          if (cs.squad.length >= 3) cs.squad.shift()
          cs.squad.push(hid)
        }
        saveState(cs)
        sfx?.('tap')
        render()
        return
      }
      if (actKey === 'pull' || actKey === 'pull-trial') {
        const trial = actKey === 'pull-trial'
        const n = trial ? 10 : Number(val)
        const list = summonExpanded(st, cs, n, Math.random, trial)
        if (!list.length) return toast?.('契约信不足，推进主线讨伐或打开右上评审台即可获取契约信！')
        pullResults = { trial, list }
        if (!trial) {
          normalizeSquad(st, cs)
          persistBoth()
          ctx.refreshBar?.()
        }
        const best = list.some((x) => x.hero.rank === 'UR') ? 'UR' : list.some((x) => x.hero.rank === 'SSR') ? 'SSR' : 'SR'
        const topPick =
          list.find((x) => x.hero.rank === 'UR' && x.isNew)?.hero ||
          list.find((x) => x.hero.rank === 'UR')?.hero ||
          list.find((x) => x.hero.rank === 'SSR' && x.isNew)?.hero ||
          list.find((x) => x.hero.rank === 'SSR')?.hero ||
          null
        clearTimeout(gachaTimer)
        gachaCeremony = { phase: 'meteor', bestRank: best, spotlightHero: topPick, showStrip: false }
        sfx?.(best)
        render()
        gachaTimer = setTimeout(() => {
          if (!gachaCeremony) return
          if (gachaCeremony.spotlightHero) {
            gachaCeremony.phase = 'spotlight'
            playHeartbeat(st, best === 'UR')
            ctx.weaponFx?.(gachaCeremony.spotlightHero.fxId, innerWidth * 0.42, innerHeight * 0.48)
          } else {
            gachaCeremony = null
          }
          render()
        }, 880)
        return
      }
      if (actKey === 'skip-ceremony') {
        clearTimeout(gachaTimer)
        if (gachaCeremony?.spotlightHero) {
          gachaCeremony.phase = 'spotlight'
        } else {
          gachaCeremony = null
        }
        render()
        return
      }
      if (actKey === 'spotlight-strip') {
        if (gachaCeremony) {
          gachaCeremony.showStrip = !gachaCeremony.showStrip
          playHeartbeat(st, false)
          render()
        }
        return
      }
      if (actKey === 'close-ceremony') {
        clearTimeout(gachaTimer)
        gachaCeremony = null
        render()
        return
      }
      if (actKey === 'inspect-hero' || actKey === 'select-harem') {
        clearTimeout(gachaTimer)
        gachaCeremony = null
        const targetId = Number(val)
        if (actKey === 'select-harem' && tab === 'harem') {
          const ordered = orderedHaremRoster()
          const oldIdx = ordered.findIndex((x) => x.id === inspectedHeroId)
          const newIdx = ordered.findIndex((x) => x.id === targetId)
          switchHaremHero(targetId, newIdx >= oldIdx ? 1 : -1)
          return
        }
        inspectedHeroId = targetId
        haremStripped = wearsStripInField(inspectedHeroId)
        haremTouchQuote = ''
        showHaremDrawer = false
        tab = 'harem'
        sfx?.('tap')
        render()
        return
      }
      if (actKey === 'toggle-strip') {
        const rail = root.querySelector('.cr-gh-avatars')
        if (rail) haremAvatarScrollLeft = rail.scrollLeft
        haremStripped = !haremStripped
        playHeartbeat(st, false)
        sfx?.('magic')
        render()
        const newRail = root.querySelector('.cr-gh-avatars')
        if (newRail) newRail.scrollLeft = haremAvatarScrollLeft
        return
      }
      if (actKey === 'audition-voice') {
        const [rawId, mode = 'tease'] = String(val).split(':')
        const h = heroById(Number(rawId))
        if (!h) return
        const prevT2 = isStripUnlocked(st, cs, h)
        const vStg0 = videoStageForHero(h.id)
        const prevT3 = heroBond(st, cs, h.id) >= 20 || !!(vStg0?.unlockVideo && cs.videos.includes(vStg0.unlockVideo.key))
        auditionStep = (auditionStep + 1) % 3
        if (mode === 'climax') {
          haremTouchQuote = climaxLineFor(h)
          if (h.stripArt) haremStripped = true
          playHeartbeat(st, true)
          if (auditionStep === 0) playEroticSfx(st, asset, 'erotic_climax.mp3', h.id, 0)
          else playHeroMoveEroticSfx(st, asset, h, 'ult')
          toast?.(`🔊 正在试听「${h.full}」绝顶高潮声线（${(VOICE_META[h.voiceType] || VOICE_META[1]).label}）`)
        } else {
          const bondNow = heroBond(st, cs, h.id)
      triggerPortraitFlutter(`boudoir-${h.id}`, 'flutter')
      triggerPortraitFlutter(`harem-${h.id}`, 'flutter')
          haremTouchQuote = auditionStep === 0 ? h.whisper : touchLineFor(h, auditionStep === 1 ? 'waist' : 'chest', bondNow)
          playHeartbeat(st, false)
          if (auditionStep === 0) playHeroMoveEroticSfx(st, asset, h, 'basic')
          else if (auditionStep === 1) playEroticSfx(st, asset, 'erotic_kiss.mp3', h.id, 0)
          else playHeroMoveEroticSfx(st, asset, h, 'skill')
          toast?.(`🔊 正在试听「${h.full}」贴耳挑逗微喘（${(VOICE_META[h.voiceType] || VOICE_META[1]).label}）`)
        }
        patchHaremTouchDOM(h, prevT2, prevT3)
        triggerPortraitFlutter(`boudoir-${h.id}`, 'flutter')
        triggerPortraitFlutter(`harem-${h.id}`, 'flutter')
        const imgTarget = root.querySelector('.cr-bt-figure img') || root.querySelector('.cr-gh-portrait') || root.querySelector('.cr-hd-art img')
        const blinkTarget = imgTarget?.parentElement?.querySelector('.cr-blink-canvas')
        const pulseFrames = [
          { transform: 'scale(1)' },
          { transform: mode === 'climax' ? 'scale(1.038) translateY(-4px)' : 'scale(1.022) translateY(-2px)' },
          { transform: 'scale(1)' },
        ]
        const pulseOpts = { duration: mode === 'climax' ? 520 : 380 }
        imgTarget?.animate?.(pulseFrames, pulseOpts)
        blinkTarget?.animate?.(pulseFrames, pulseOpts)
        return
      }
      if (actKey === 'touch-hero') {
        const [rawId, zone = 'chest'] = String(val).split(':')
        triggerHaremBodyTouch(Number(rawId), zone, e.clientX, e.clientY)
        return
      }
      if (actKey === 'jump-3d-room') {
        const hid = Number(val) || 1
        if (window.G?.dressing) {
          window.G.dressing({ hero: hid }, () => window.G?.crusade?.('harem', { heroId: hid }))
        }
        return
      }
      if (actKey === 'open-3d-weapon') {
        const hid = Number(val) || 1
        if (window.G?.weapon3d) window.G.weapon3d(hid)
        return
      }
      if (actKey === 'jump-date') {
        const hid = Number(val)
        if (hid === 4 && window.G?.queenDate) window.G.queenDate()
        else if (hid <= 3 && window.G?.date) window.G.date(hid, window.Wardrobe?.current?.(st, hid) || 'night')
        return
      }
    }

    let parallaxRaf = 0
    root.onpointerdown = (e) => {
      if (tab === 'battle' && battle?.phase === 'play' && battle.kneadState?.active) {
        if (e.target.closest('button[data-cr="move"]')) return
        const rubStage = e.target.closest('[data-knead-stage="1"]')
        if (rubStage) {
          kneadHolding = true
          lastKneadPt = { x: e.clientX, y: e.clientY }
          if (!e.target.closest('[data-cr="knead-tap"]')) {
            applyKneadStep(28, e.clientX, e.clientY)
          }
        }
      }
    }
    root.onpointerup = () => {
      kneadHolding = false
      lastKneadPt = null
    }
    root.onpointercancel = () => {
      kneadHolding = false
      lastKneadPt = null
    }
    root.onpointermove = (e) => {
      if (tab === 'battle' && battle?.phase === 'play' && battle.kneadState?.active && !activeCutin) {
        const rubStage = e.target.closest?.('[data-knead-stage="1"]')
        if (rubStage && (e.pointerType === 'mouse' || kneadHolding || e.buttons > 0)) {
          const prev = lastKneadPt
          lastKneadPt = { x: e.clientX, y: e.clientY }
          if (prev) {
            const dx = e.clientX - prev.x
            const dy = e.clientY - prev.y
            const dist = Math.hypot(dx, dy)
            if (dist >= 2 && dist < 240) {
              applyKneadStep(dist, e.clientX, e.clientY, dx, dy)
            }
          }
        }
        return
      }
      if (!haremFullscreen && (tab !== 'harem' || cs.liteFx)) return
      const theater = haremFullscreen ? root.querySelector('.cr-boudoir-theater') : root.querySelector('.cr-hub.is-genshin-harem')
      if (!theater) return
      const cx = e.clientX
      const cy = e.clientY
      if (parallaxRaf) return
      parallaxRaf = requestAnimationFrame(() => {
        parallaxRaf = 0
        const w = window.innerWidth || 1280
        const h = window.innerHeight || 800
        const mx = Math.max(-1, Math.min(1, (cx / w - 0.5) * 2))
        const my = Math.max(-1, Math.min(1, (cy / h - 0.5) * 2))
        theater.style.setProperty('--mx', mx.toFixed(3))
        theater.style.setProperty('--my', my.toFixed(3))
      })
    }
    root.onpointerleave = () => {
      kneadHolding = false
      lastKneadPt = null
      const theater = root.querySelector('.cr-boudoir-theater') || root.querySelector('.cr-hub.is-genshin-harem')
      if (theater) {
        theater.style.setProperty('--mx', '0')
        theater.style.setProperty('--my', '0')
      }
    }
    root.addEventListener(
      'wheel',
      (e) => {
        const rail = e.target?.closest?.('.cr-gh-avatars')
        if (!rail) return
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && rail.scrollWidth > rail.clientWidth) {
          rail.scrollLeft += e.deltaY
          e.preventDefault()
        }
      },
      { passive: false },
    )

    // 悬停 / 键盘聚焦技能与秘术按钮时：零重绘实时点亮目标框、闪烁即将碎裂的护盾格（◆）并悬浮元素反应/破防预演铭牌
    function clearLiveMovePreview() {
      if (!activePreviewKey) return
      activePreviewKey = null
      root.querySelectorAll('.is-preview-target, .is-preview-break, .is-preview-ally, .is-shred-preview').forEach((el) => {
        el.classList.remove('is-preview-target', 'is-preview-break', 'is-preview-ally', 'is-shred-preview')
      })
      root.querySelectorAll('.cr-foe-preview-pill').forEach((el) => el.remove())
    }

    function applyLiveMovePreview(actionKey) {
      if (!battle || tab !== 'battle' || battle.phase !== 'play' || activeCutin || parryState) return
      if (activePreviewKey === actionKey) return
      clearLiveMovePreview()
      const pv = previewBattleMove(battle, actionKey)
      if (!pv.ok) return
      activePreviewKey = actionKey

      if (pv.scope === 'allies') {
        const allyNodes = root.querySelectorAll('.cr-ally-unit')
        pv.targetAllyIndices.forEach((ai) => allyNodes[ai]?.classList.add('is-preview-ally'))
        return
      }

      pv.targets.forEach((t) => {
        const foeCard = root.querySelector(`.cr-enemy-card[data-eidx="${t.enemyIdx}"]`)
        if (!foeCard || foeCard.classList.contains('is-dead')) return
        foeCard.classList.add('is-preview-target')
        if (t.willBreak) foeCard.classList.add('is-preview-break')

        if (t.shred > 0) {
          const activePips = [...foeCard.querySelectorAll('.cr-shield-pips i.on')]
          for (let k = 0; k < t.shred && k < activePips.length; k++) {
            activePips[activePips.length - 1 - k].classList.add('is-shred-preview')
          }
        }

        const parts = []
        if (t.willInterrupt) parts.push('⚡ 破盾打断蓄力!')
        else if (t.willBreak) parts.push('💥 本击破防 BREAK!')
        else if (t.shred > 0) parts.push(`削盾 -${t.shred}◆`)
        if (t.reaction) parts.push(`✦ 引爆【${t.reaction.name}】`)
        else if (t.primeElem && battle.enemies[t.enemyIdx]?.elemMark !== t.primeElem) parts.push(`烙印·${t.primeElem}`)
        if (t.guardedByCover && !t.willBreak) parts.push('🛡 掩护减伤')

        if (parts.length) {
          const stageBox = foeCard.querySelector('.cr-foe-stage') || foeCard
          const pill = document.createElement('div')
          pill.className = `cr-foe-preview-pill ${t.willBreak ? 'is-break' : t.reaction ? 'is-rxn' : ''}`
          pill.textContent = parts.join(' · ')
          stageBox.appendChild(pill)
        }
      })
    }

    function resolvePreviewActionFromNode(target) {
      if (!target?.closest) return null
      const moveBtn = target.closest('[data-cr="move"]:not(:disabled)')
      if (moveBtn) return moveBtn.dataset.val || null
      const cmdBtn = target.closest('[data-cr="cmd-skill"]:not(:disabled)')
      if (cmdBtn && cmdBtn.dataset.val) return `cmd:${cmdBtn.dataset.val}`
      return null
    }

    root.addEventListener('pointerover', (e) => {
      const key = resolvePreviewActionFromNode(e.target)
      if (key) applyLiveMovePreview(key)
    })
    root.addEventListener('pointerout', (e) => {
      if (!activePreviewKey) return
      const nextKey = resolvePreviewActionFromNode(e.relatedTarget)
      if (!nextKey) clearLiveMovePreview()
    })
    root.addEventListener('focusin', (e) => {
      const key = resolvePreviewActionFromNode(e.target)
      if (key) applyLiveMovePreview(key)
    })
    root.addEventListener('focusout', (e) => {
      if (!activePreviewKey) return
      const nextKey = resolvePreviewActionFromNode(e.relatedTarget)
      if (!nextKey) clearLiveMovePreview()
    })

    root.onkeydown = (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        const roleBtn = e.target.closest('[role="button"][data-cr]')
        if (roleBtn && roleBtn.tagName !== 'BUTTON') {
          e.preventDefault()
          roleBtn.click()
        }
      }
    }

    const onKey = (e) => {
      if (document.querySelector('dialog[open]') || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return
      if (e.key === 'Escape') {
        if (showGuideModal) {
          e.preventDefault()
          e.stopPropagation()
          showGuideModal = false
          render()
          return
        }
        if (activeVideoModal) {
          e.preventDefault()
          e.stopPropagation()
          pauseModalVideos()
          activeVideoModal = null
          render()
          return
        }
        if (haremFullscreen) {
          e.preventDefault()
          e.stopPropagation()
          haremFullscreen = false
          render()
          return
        }
        if (gachaCeremony) {
          e.preventDefault()
          e.stopPropagation()
          clearTimeout(gachaTimer)
          gachaCeremony = null
          render()
          return
        }
        if (activeTryst) {
          e.preventDefault()
          e.stopPropagation()
          activeTryst = null
          render()
          return
        }
        if (activeSurrender) {
          e.preventDefault()
          e.stopPropagation()
          activeSurrender = null
          render()
          return
        }
        if (activePreludeStage) {
          e.preventDefault()
          e.stopPropagation()
          activePreludeStage = null
          render()
          return
        }
        if (showHaremDrawer) {
          e.preventDefault()
          e.stopPropagation()
          showHaremDrawer = false
          render()
          return
        }
      }
      if (tab === 'harem' && !haremFullscreen && !activeTryst && !activeVideoModal && !activeSurrender && !showHaremDrawer) {
        if (e.key === 'ArrowLeft' || e.key === '[') {
          e.preventDefault()
          stepHaremHero(-1)
          return
        }
        if (e.key === 'ArrowRight' || e.key === ']') {
          e.preventDefault()
          stepHaremHero(1)
          return
        }
      }
      if (tab !== 'battle' || !battle || battle.phase !== 'play' || activeCutin) return
      if (parryState && (e.code === 'Space' || e.key === ' ')) {
        e.preventDefault()
        e.stopPropagation()
        finishPendingEnemyTurn(true)
        return
      }
      const low = e.key.toLowerCase()
      if (e.key === '1') {
        e.preventDefault()
        performPlayerMove('basic')
      } else if (e.key === '2') {
        e.preventDefault()
        performPlayerMove('skill')
      } else if (e.key === '3') {
        e.preventDefault()
        performPlayerMove('ult')
      } else if (e.key === '4') {
        e.preventDefault()
        performPlayerMove('dualUlt')
      } else if (low === 'r') {
        e.preventDefault()
        const odRes = toggleOverdrive(battle)
        if (!odRes.ok) toast?.(odRes.reason)
        else {
          if (odRes.overdrive) playSupportFoley(st, 'shield')
          patchBattleLightweightControls()
        }
      } else if (low === 'z' || low === 'x' || low === 'c') {
        e.preventDefault()
        const zKey = low === 'z' ? 'core' : low === 'x' ? 'chest' : 'limb'
        if (setAimZone(battle, zKey)) {
          sfx?.('tap')
          patchBattleLightweightControls()
        }
      } else if (low === 'q') {
        e.preventDefault()
        performCommanderMove('caress')
      } else if (low === 'w') {
        e.preventDefault()
        performCommanderMove('incense')
      } else if (low === 'e') {
        e.preventDefault()
        performCommanderMove('nectar')
      } else if (e.key === 'Tab' && battle.enemies.length > 1) {
        e.preventDefault()
        const nextT = (battle.targetIdx + 1) % battle.enemies.length
        if (selectTarget(battle, nextT)) patchBattleLightweightControls()
      } else if (e.key === '?' || low === 'h') {
        e.preventDefault()
        showGuideModal = !showGuideModal
        render()
      } else if (low === 'a') {
        e.preventDefault()
        autoMode = !autoMode
        render()
        scheduleAutoIfNeeded()
      }
    }
    document.addEventListener('keydown', onKey, true)

    if (bootAction === 'bossBurst') {
      startStage(9, true, null)
      if (battle) {
        const bossIdx = battle.enemies.findIndex((e) => e.hasPartStrip)
        if (bossIdx >= 0) {
          const bossFoe = battle.enemies[bossIdx]
          selectTarget(battle, bossIdx)
          bossFoe.activePart = bossFoe.guardedPart === 'chest' ? 'waist' : 'chest'
          bossFoe.guard = 52
          battle.coachCue = {
            heroId: battle.allies[0]?.id || 4,
            kind: 'aim',
            text: '「已瞄准她的敏感衣扣！先出 1 招击溃防备心，即可按住滑动揉捏并接大招缓慢脱去单件衣衫♥」',
          }
          render()
        }
      }
    } else {
      if (bootAction && typeof bootAction === 'object' && bootAction.heroId) {
        inspectedHeroId = Number(bootAction.heroId) || 1
        haremStripped = wearsStripInField(inspectedHeroId)
        if (bootAction.fullscreen) haremFullscreen = true
      }
      render()
    }

    return () => {
      clearTimeout(autoTimer)
      clearTimeout(cutinTimer)
      clearTimeout(shakeTimer)
      clearTimeout(gachaTimer)
      clearTimeout(introTimer)
      clearTimeout(parryTimer)
      clearTimeout(orbTimer)
      if (parallaxRaf) cancelAnimationFrame(parallaxRaf)
      blinkDisposed = true
      clearTimeout(blinkSleep)
      document.removeEventListener('visibilitychange', onBlinkVisibility)
      if (blinkRaf) cancelAnimationFrame(blinkRaf)
      blinkActors.clear()
      clearFxTimers()
      destroyFxCanvas()
      pauseModalVideos()
      stopEroticSfx()
      if (typeof document !== 'undefined') {
        document.body.classList.remove('is-combat-theater')
      }
      document.removeEventListener('keydown', onKey, true)
      root.remove()
    }
  }

  window.StarCrusade = {
    ROSTER,
    STAGES,
    ABYSS_TRIAL_STAGE,
    ABYSS_AFFIXES,
    abyssAffixByKey,
    FOE_TRAITS,
    ENEMY_BESTIARY,
    CRUSADE_RELICS,
    HERO_TRYSTS,
    ELEM_META,
    VOICE_META,
    ENEMY_INTENTS,
    ALL_BOUDOIR_ARTS,
    EROTIC_SFX_FILES,
    COMMANDER_SKILLS,
    AIM_ZONES,
    ROLE_PASSIVES,
    STARTER_IDS,
    PERSONA_META,
    STRIP_PARTS,
    BOSS_GARMENTS,
    PORTRAIT_BLINK_ATLAS,
    shouldBootOnboarding,
    pickStarterCompanion,
    heroById,
    stageById,
    relicById,
    trystForHero,
    pickHeroTryst,
    unlockedRelics,
    heroRelic,
    equipRelic,
    cycleHeroRelic,
    videoStageForHero,
    surrenderStageForHero,
    climaxLineFor,
    levelStats,
    setWardrobe3d(hid, key, storage) {
      const id = Number(hid)
      if (!Number.isInteger(id) || id < 1 || id > 4 || typeof key !== 'string') return false
      const cs = loadState(storage)
      cs.wardrobe3d = { ...(cs.wardrobe3d || {}), [id]: key }
      if (id === 4) {
        const stripSet = new Set(cs.wearStrip || [])
        if (key === 'night' || key === 'bunny') stripSet.add(4)
        else stripSet.delete(4)
        cs.wearStrip = [...stripSet]
      }
      saveState(cs, storage)
      return true
    },
    bindProfile, freshState,
    loadState,
    saveState,
    resetState,
    allOwnedIds,
    heroLevel,
    heroBond,
    commanderLevel,
    isStripUnlocked,
    giftIncense,
    playLobbyVoice,
    playSupportFoley,
    playCombatImpactFoley,
    applyReviewAction,
    openReviewConsole,
    summonExpanded, nextOdds, rewardPlan, lootPlan, rates:RATES,
    normalizeSquad,
    autoBestSquad,
    engine: {
      createBattle,
      selectTarget,
      setAimZone,
      selectBodyPart,
      kneadBossPart,
      triggerRedressCounter,
      toggleOverdrive,
      collectBattleOrb,
      parryTiming,
      resolvePendingEnemyTurn,
      hasActiveVanguardCover,
      resolveElemReaction,
      previewBattleMove,
      computeBattleMvp,
      squadCounterStats,
      squadResonances,
      allyEffSpd,
      pickNextAllyIndex,
      buildActionTimeline,
      findDualUltPartner,
      commanderAct,
      act,
      autoPickMove,
    },
    mount,
  }
})()
