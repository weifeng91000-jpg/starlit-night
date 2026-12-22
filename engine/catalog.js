// One source of card data for combat, preflight, and validating earlier face-up hands.
import { deckUnlocks } from './weave'
import { patterns,bonusName } from './duet'
const cards = Object.create(null)
function card(id, hero, kind, element, name, attack, shield = 0, heal = 0, effects = {}) {
  const { pierce, charge, reflect, hunt, burst, finish, riposte } = effects
  const desc = [
    pierce && '穿盾',
    charge && '蓄势 +' + charge,
    reflect && '格挡反伤至多 ' + reflect,
    hunt && '目标已受伤时攻 +' + hunt,
    burst && '有蓄势时攻 +' + burst,
    finish && '第 4 拍攻 +' + finish,
    riposte && '对方出牌带盾时攻 +' + riposte,
  ]
    .filter(Boolean)
    .join(' · ')
  const effect = desc || (heal && shield ? '先治疗并加盾，再攻击' : heal ? '先治疗，再攻击' : shield ? '先加盾，再攻击' : '直接攻击')
  return (cards[id] = { id, hero, kind, element, name, attack, shield, heal, desc: effect, ...effects })
}
const heroes = {}
function hero(id, name, element, weapon, desc, moves) {
  const list = moves.map((args, i) => card('h' + id + (i + 1), id, i === 4 ? '绝技' : '技能', element, ...args))
  heroes[id] = { id, name, element, weapon, desc, skill: list[4].name, cards: list }
}
hero(1, '紫弦', '月', '星月长弓', '拉弓蓄势，贯穿护盾', [
  ['听风引弦', 5, 2, 0, { charge: 3 }],
  ['弧光箭', 7, 0, 0, { pierce: true }],
  ['踏月回身', 4, 5],
  ['追星连珠', 6, 0, 0, { hunt: 3 }],
  ['弦月穿心', 9, 0, 0, { burst: 3, pierce: true }],
])
hero(2, '璃歌', '水', '潮汐法杖', '水幕抗伤，回流治疗', [
  ['听潮', 5, 3, 0, { charge: 2 }],
  ['珍珠水幕', 4, 6],
  ['白浪', 7, 0, 2],
  ['摇篮曲', 5, 0, 4],
  ['潮歌回响', 7, 2, 4],
])
hero(3, '绯雪', '风', '长柄刃枪', '识破盾势，踏风突刺', [
  ['迎风架枪', 4, 4, 0, { charge: 2 }],
  ['惊铃', 6, 2, 0, { riposte: 3 }],
  ['落樱刺', 6, 1, 0, { pierce: true }],
  ['踏枝', 5, 0, 0, { charge: 4 }],
  ['千樱吹雪', 9, 0, 0, { pierce: true, riposte: 4 }],
])
hero(4, '焰姬', '火', '龙首权杖', '攒下龙炎，在第四拍落陨星', [
  ['余烬', 6, 1, 0, { charge: 3 }],
  ['龙鳞', 5, 5],
  ['焚风', 8, 0, 0, { hunt: 2 }],
  ['点燃龙星', 5, 2, 0, { charge: 4 }],
  ['赤龙天陨', 10, 0, 0, { finish: 5 }],
])
hero(5, '绛雪', '火', '徒手火术', '用火印蓄势，再引爆红莲', [
  ['掌心火印', 4, 2, 0, { charge: 4 }],
  ['流火', 6, 0, 0, { burst: 4 }],
  ['双印', 5, 1, 0, { charge: 3 }],
  ['并蒂莲', 5, 4, 0, { burst: 2 }],
  ['红莲焚心', 8, 0, 0, { burst: 6 }],
])
hero(6, '瑶光', '月', '月轮法杖', '展开月镜，格挡并反击', [
  ['碎月', 6, 2, 0, { reflect: 2 }],
  ['满镜', 3, 5, 0, { reflect: 4 }],
  ['幻影', 5, 2, 0, { charge: 3 }],
  ['镜光回旋', 7, 0, 2],
  ['月蚀之镜', 5, 6, 0, { reflect: 6 }],
])
hero(7, '夜莺', '风', '翡翠匕首', '先伤敌，再逐拍追击', [
  ['飞刃', 6, 0, 0, { pierce: true, charge: 2 }],
  ['折返', 5, 3, 0, { hunt: 2 }],
  ['双刃合击', 6, 0, 0, { hunt: 4 }],
  ['影袭', 4, 5, 0, { hunt: 1 }],
  ['疾风连斩', 7, 0, 0, { hunt: 6 }],
])
hero(8, '艾琳', '光', '双手大剑', '举剑格挡，蓄势重劈', [
  ['剑脊格挡', 3, 6, 0, { charge: 2 }],
  ['巡礼', 6, 4],
  ['金辉', 5, 1, 0, { charge: 4 }],
  ['黎明重斩', 7, 0, 0, { burst: 4 }],
  ['圣辉守誓', 7, 6, 0, { burst: 2 }],
])

// 只替换普通技能的第四格。牌库、敌方推演和读档校验都以同一份出战快照为准。
const slot = 3
for (const t of patterns) {
  const choices=Object.entries(t.branches).map(([element,b])=>'前'+element+' '+bonusName(b))
  card('pair'+t.id,0,'合奏',t.element,t.name,t.attack,t.shield,0,{pair:t.id,desc:choices.join(' · ')})
}
const special = {
  1: {
    echo: card('s1e', 1, '结契', '月', '叩窗鸣镝', 5, 0, 0, { pierce: true, charge: 4 }),
    vow: card('s1v', 1, '结契', '月', '北塔双星', 5, 0, 0, { burst: 6 }),
    arc: card('s1a', 1, '结契', '月', '断潮一矢', 4, 0, 0, { pierce: true, riposte: 4 }),
    bay: card('s1b', 1, '结契', '月', '弦上月', 3, 4, 0, { reflect: 3 }),
  },
  2: {
    echo: card('s2e', 2, '结契', '水', '许愿潮音', 2, 0, 4, { charge: 3 }),
    vow: card('s2v', 2, '结契', '水', '银螺回声', 3, 3, 0, { reflect: 3 }),
    arc: card('s2a', 2, '结契', '水', '逐浪急歌', 3, 0, 0, { hunt: 4, charge: 3 }),
    bay: card('s2b', 2, '结契', '水', '长明小调', 3, 4, 3),
  },
  3: {
    echo: card('s3e', 3, '结契', '风', '山茶破阵', 5, 0, 0, { pierce: true, riposte: 4 }),
    vow: card('s3v', 3, '结契', '风', '归铃一枪', 5, 0, 0, { finish: 6 }),
    arc: card('s3a', 3, '结契', '风', '踏雪破晓', 5, 0, 0, { burst: 5 }),
    bay: card('s3b', 3, '结契', '风', '护花铃', 3, 5, 0, { riposte: 3 }),
  },
}

const decks = []
function deck(id, name, color, desc, moves) {
  decks.push({ id, name, color, unlock: deckUnlocks[id], desc, cards: moves.map((args, i) => card(id + i, 0, '战术', ...args)) })
}
deck('dawn', '晨星', '#ffd77d', '攻守均衡，补足水月缺少的元素', [
  ['光', '启明星', 5, 4],
  ['风', '轻羽', 5, 1, 0, { charge: 3 }],
  ['火', '焰信', 8],
  ['光', '晨曦', 5, 2, 2],
])
deck('cinder', '赤羽', '#ff8a76', '交替风火，蓄势接爆发', [
  ['风', '热风', 5, 1, 0, { charge: 4 }],
  ['火', '火羽', 7, 0, 0, { burst: 4 }],
  ['风', '卷云', 6, 3],
  ['火', '焰落', 7, 0, 0, { finish: 5 }],
])
deck('tide', '潮镜', '#65cfff', '水月回转，穿盾后回复生命', [
  ['月', '映海', 7, 2, 0, { pierce: true }],
  ['水', '涌泉', 6, 1, 4],
  ['水', '潮墙', 4, 6, 0, { charge: 2 }],
  ['月', '落珠', 8, 0, 0, { burst: 4 }],
])
deck('wing', '逐猎', '#65e4be', '以穿盾开场，瞄准伤敌追击', [
  ['风', '穿叶', 7, 1, 0, { pierce: true, charge: 2 }],
  ['光', '光矢', 6, 2, 0, { hunt: 4 }],
  ['火', '烙痕', 8, 0, 0, { hunt: 4 }],
  ['风', '鹰落', 7, 0, 0, { hunt: 5 }],
])
deck('glass', '折光', '#b19aff', '架盾反伤，也能针对敌盾反打', [
  ['月', '倒影', 5, 5, 0, { reflect: 4 }],
  ['风', '折羽', 7, 2, 0, { riposte: 4, pierce: true }],
  ['光', '镜阵', 5, 6, 0, { reflect: 5 }],
  ['水', '回光', 6, 3, 3],
])
deck('oath', '圣誓', '#ffcf83', '攒盾蓄力，守到最后一拍', [
  ['光', '壁垒', 4, 7, 0, { charge: 3 }],
  ['月', '斩誓', 9, 0, 0, { burst: 4, pierce: true }],
  ['火', '金焰', 7, 4, 0, { charge: 1 }],
  ['光', '长夜将尽', 8, 3, 0, { finish: 6 }],
])
deck('nova', '星陨', '#ff86bb', '风火蓄势，连携引爆终局', [
  ['风', '星轨', 7, 2, 0, { charge: 4 }],
  ['火', '赤曜', 8, 0, 0, { burst: 5, charge: 2 }],
  ['月', '彗尾', 9, 1, 0, { pierce: true, hunt: 4 }],
  ['光', '群星落幕', 8, 4, 0, { finish: 6 }],
])
const deckBy = Object.fromEntries(decks.map((d) => [d.id, d]))

// 信物是两人共用的一张牌。场景按已收录结局解锁，重温剧情或切换「当前」不会替玩家换牌。
const keepsakes = []
function keepsake(id, hero, place, skill, stories, [element, name, attack, shield, heal, desc]) {
  const move = card('r' + id, 0, '信物', element, name, attack, shield, heal, { owner: hero, venue: id, desc })
  const requirement = '收录' + heroes[hero].name + '·' + place + '任一主线结局'
  const ends = Object.keys(stories).map(Number)
  keepsakes.push({ id, name, hero, place, skill, stories, requirement, ends, card: move })
}
keepsake(
  8,
  1,
  '镜潮灯舟',
  '同舟',
  {
    11: '天亮时，船绳还系着。她披着你的衬衫，朝岸上喊了声「两碗」。',
    12: '绳结松开了，窗边两张凳子却挨在一起。她连筷子都替你留了一双。',
  },
  ['光', '灯舟绳结', 6, 4, 0, '本拍敌攻 ≥10 时，敌攻 −5'],
)
keepsake(
  13,
  1,
  '蔷薇舞厅',
  '错拍',
  {
    16: '最后八小节，你们都忘了数拍子。合影上，她给你的名字留了位置。',
    17: '舞票和那只长手套收在一起。周四，还欠她最后一步。',
  },
  ['火', '蔷薇舞票', 8, 1, 0, '第 3 拍敌攻 −5，封住敌方新蓄势'],
)
keepsake(
  18,
  1,
  '北塔天文台',
  '双星',
  {
    21: '两行墨迹叠在双星邮戳下。你们写的都是「回来以后，一起吃晚饭」。',
    22: '她在北塔练了一晚你的名字。下封信的抬头，终于可以省去「团长」。',
  },
  ['月', '双星邮戳', 8, 3, 0, '克制时追加 5 点无视护盾的伤害'],
)
keepsake(
  32,
  2,
  '海底剧场',
  '和声',
  {
    33: '票根泡皱了，她却说下次还认。唱低半个调的那句，她也记进了谱里。',
    34: '散场后，贝壳都翻了过去。她贴在你耳边的声音，只有你记得。',
  },
  ['水', '银螺票根', 7, 0, 5, '溢出的治疗转为等量护盾，含连携'],
)
keepsake(
  38,
  3,
  '夏夜祭',
  '识破',
  {
    39: '你松开红线，牵住她的手。铃铛一响，全山都知道你们一起来了。',
    40: '红线收进了匣子。明晚换你先开口，这回连赌约都省了。',
  },
  ['风', '红线铃铛', 7, 4, 0, '敌方穿盾时，封住穿盾并加 5 攻'],
)
const relicBy = Object.fromEntries(keepsakes.map((item) => [item.id, item]))
const relicOf = (id) => Number.isInteger(id) && relicBy[id]

// 每只敌人有 8 张本族牌、4 张副系牌和 2 张主招。普通关的主招取自该族的一张技能。
const families = {}
function family(art, moves) {
  families[art] = moves.map((args, i) => card(art + i, 0, '敌技', ...args))
}
family('moth', [
  ['火', '火星', 5, 1],
  ['火', '偷焰', 4, 1, 0, { charge: 3 }],
  ['火', '扑灯', 6, 0, 0, { burst: 3 }],
  ['光', '磷粉', 4, 4],
  ['光', '金茧', 5, 3, 0, { charge: 2 }],
  ['火', '炽翼', 8, 1, 0, { burst: 3 }],
])
family('shell', [
  ['水', '盐雾', 5, 1, 2],
  ['水', '含珠', 4, 4, 0, { charge: 2 }],
  ['水', '溺歌', 6, 0, 4],
  ['月', '贝齿', 6, 1, 0, { pierce: true }],
  ['月', '沉璧', 5, 3, 0, { reflect: 2 }],
  ['水', '吞舟', 7, 2, 4],
])
family('kite', [
  ['风', '裂羽', 6, 1, 0, { pierce: true }],
  ['风', '飞翎', 6, 0, 0, { hunt: 4 }],
  ['风', '盘旋', 5, 3, 0, { charge: 3 }],
  ['火', '赤爪', 7, 0, 0, { hunt: 3 }],
  ['光', '遮日', 6, 4],
  ['风', '破云俯冲', 8, 0, 0, { hunt: 5 }],
])
family('mirror', [
  ['月', '碎镜', 6, 3, 0, { reflect: 2 }],
  ['月', '镜中人', 5, 5, 0, { reflect: 4 }],
  ['月', '逆弦', 8, 0, 0, { pierce: true }],
  ['光', '折射', 5, 5, 0, { charge: 2 }],
  ['水', '月井', 6, 1, 3],
  ['月', '蚀月', 7, 5, 0, { reflect: 5 }],
])
family('knight', [
  ['光', '圣铠', 5, 6, 0, { charge: 2 }],
  ['光', '裁决', 7, 2, 0, { burst: 4 }],
  ['光', '昼光', 6, 3, 0, { reflect: 3 }],
  ['风', '开道', 6, 3, 0, { charge: 3 }],
  ['火', '残阳', 8, 1, 0, { riposte: 4 }],
  ['光', '断誓', 9, 3, 0, { finish: 5 }],
])
family('dragon', [
  ['月', '龙牙', 8, 1, 0, { pierce: true, hunt: 2 }],
  ['风', '折空', 6, 3, 0, { charge: 3 }],
  ['火', '星火', 8, 1, 0, { burst: 4 }],
  ['光', '古鳞', 6, 5, 0, { reflect: 3 }],
  ['水', '衔潮', 7, 1, 4],
  ['月', '葬星', 9, 2, 0, { pierce: true, finish: 4 }],
])

export { cards, heroes, slot, special, decks, deckBy, keepsakes, relicOf }
