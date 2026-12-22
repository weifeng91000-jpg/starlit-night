import type {Tribe} from './contracts'

// Canonical encounter recipes. Data import is intentionally independent from
// browser globals so the save reader can validate a deck before a game starts.
type Encounter = readonly [string,string,Tribe,number,string,string?]
export const chapters = ([
  ['雾港残灯', '火', '#ff8a76', 'moth', '焚灯蛾后', '星港一夜熄了七座灯塔。最后一盏灯里，有只飞蛾衔着半枚封蜡。'],
  ['月沉盐湾', '水', '#65cfff', 'shell', '溺歌蚌母', '封蜡上粘着盐花。退潮时，礁石下有人用璃歌的声音呼救。'],
  ['千羽山道', '风', '#65e4be', 'kite', '裂云隼王', '海螺里藏着一根金色尾羽。沿着它指的方向，你们看见逆风而行的飞鸟。'],
  ['逆星钟楼', '月', '#b19aff', 'mirror', '蚀月镜灵', '金羽卡住了钟轮。取下它的瞬间，镜子里的你们同时拔出了武器。'],
  ['白昼圣庭', '光', '#ffd77d', 'knight', '空心圣骑', '镜面背后是永昼的庭院。守门人还在站岗，盔甲里却空空荡荡。'],
  ['星夜尽头', '月', '#ff86bb', 'dragon', '噬星古龙', '最后一块封蜡在古龙爪下。它守着星港第一封从未送达的契约信。'],
] as const).map(([name, element, color, art, boss, story], i) => ({ id: i + 1, name, element, color, art, boss, story }))

export const encounters:readonly Encounter[] = [
  // 敌名，策略，副系，主攻招式，战前建议
  ['偷火灯蛾', '试探', 'moth', 0, '看本拍意图选牌。水、月克火，水、火克光。'],
  ['金须灰蛾', '蓄势', 'moth', 1, '敌人有蓄势时会在下一拍加攻。试试先架盾，再换元素连携。'],
  ['盐翼蛾群', '续航', 'shell', 4, '水牌可以把伤补回来。满血时先出护盾或蓄势牌。'],
  ['赤尾巡蛾', '追击', 'mirror', 2, '留一张绝技给下一局。每局可以把一张手牌换到牌堆底。'],
  ['焚灯蛾后', '蓄势', 'kite', 5, '第三拍的烈焰很猛，提前留水牌或厚盾。', '第三拍敌方攻击 +3'],
  ['浅湾珠蚌', '续航', 'kite', 0, '治疗先于伤害。第一拍压血后，防备敌方立刻回潮。'],
  ['冷泉石贝', '守势', 'mirror', 1, '贝壳容易积盾。月连携或穿盾技可以直接打到生命。'],
  ['裂齿海螺', '强攻', 'kite', 3, '风、月都克水。把不同元素的牌交替排好。'],
  ['雾音海歌者', '反击', 'mirror', 4, '反伤来自格挡，穿盾可以避开它。'],
  ['溺歌蚌母', '续航', 'mirror', 5, '绯雪的风枪克水。留好穿盾技，压过最后两拍的回复。', '第三、四拍敌方各治疗 2'],
  ['山岚幼隼', '强攻', 'moth', 0, '火、光克风。用赤羽战术，或让火系伙伴同行。'],
  ['斑羽猎手', '追击', 'shell', 1, '敌人专攻伤者。首拍护盾能让它的追击落空。'],
  ['驮铃长隼', '蓄势', 'mirror', 2, '蓄势加在下一拍。试试璃歌配绯雪，逐猎的火、光牌都克风。'],
  ['赤爪金雕', '追击', 'knight', 3, '若开局被压得太狠，第一局可以让掉，保留强牌。'],
  ['裂云隼王', '追击', 'knight', 5, '带上逐猎，让璃歌守住半血线。火系伙伴也能压制隼王。', '拍初我方生命 ≤13 时敌方攻击 +3'],
  ['钟摆铜镜', '反击', 'shell', 0, '用风或光克制镜片。对方出反伤时，尝试切换到月。'],
  ['北塔摆偶', '守势', 'knight', 3, '光盾很厚。先用水或火克光，再用月穿过剩下的盾。'],
  ['无面钟匠', '蓄势', 'kite', 2, '无面钟匠会留着穿盾牌，最后一拍优先看生命差。'],
  ['倒影舞者', '反击', 'mirror', 1, '把攻击打在反射上很吃亏。可换牌找穿盾，或趁机蓄势。'],
  ['蚀月镜灵', '反击', 'dragon', 5, '让绯雪配紫弦，交替风月穿盾。若带璃歌，试试逐猎。', '敌方每拍格挡反伤上限 +2'],
  ['瓷甲卫士', '守势', 'moth', 0, '水火克光。试试璃歌和绯雪，带上圣誓，先蓄势再用斩誓。'],
  ['烙印执旗官', '蓄势', 'kite', 1, '裁决会引爆蓄势。留一张璃歌的水牌克光，再接住这一击。'],
  ['斜阳守门人', '反击', 'mirror', 2, '对手这张牌带盾，绯雪的惊铃才能破阵。上一拍的余盾不算。'],
  ['神殿断剑', '强攻', 'dragon', 4, '残阳遇到带盾的牌会加攻。用璃歌的白浪克火，还能回血。'],
  ['空心圣骑', '守势', 'knight', 5, '首、三拍圣骑会加盾。断誓末拍多 5 攻，试试把终击牌留到那时。', '第一、三拍敌方各得 2 盾'],
  ['摘星幼龙', '连携', 'shell', 0, '幼龙换色很快，给自己留两种以上的元素应对。'],
  ['焚天赤龙', '蓄势', 'kite', 2, '星火会点燃蓄势。试试圣誓的壁垒，接斩誓反打。'],
  ['逆鳞白龙', '反击', 'knight', 3, '看清龙鳞反射的时机再出绝技。护盾也能挡住普通伤害。'],
  ['坠星双生龙', '连携', 'mirror', 1, '想好下一局需要的牌。对方若已经落败一局，就不会让局。'],
  ['噬星古龙', '连携', 'dragon', 5, '试试星陨。古龙变色会加攻，留一张风或光牌防备葬星。', '敌方触发连携时额外攻击 +2'],
]

function legend(id:number,title:string,field:string,tip:string,recipe:string) {
  const list=recipe.split(' ')
  if (list.length!==14 || list.some(id => !/^(moth|shell|kite|mirror|knight|dragon)[0-5]$/.test(id)))
    throw Error('传奇首领牌表无效')
  return Object.freeze({id,title,field,tip,recipe:Object.freeze(list)})
}
export const legends = [
  legend(5, '引火入灯', '带着蓄势出牌的一方，本拍攻击穿盾',
    '看敌方上拍的蓄势。炽翼将至时，先准备治疗或能抢下本局的爆发。',
    'moth5 moth5 moth5 moth4 moth1 moth1 moth2 shell5 shell5 mirror1 mirror3 kite2 dragon3 dragon4'),
  legend(10, '满潮珠帘', '双方溢出的治疗全部转为护盾',
    '吞舟在满血时也会结盾。留一张穿盾牌，或先用治疗把自己的盾堆起来。',
    'shell5 shell5 shell5 shell1 shell2 dragon4 dragon3 mirror4 mirror5 knight0 knight4 knight3 kite2 kite5'),
  legend(15, '借风为甲', '打出连携时，新蓄势同时提供等量护盾',
    '先用月或水起手，再换风蓄势。预留爆发牌，别把蓄势都留在第四拍。',
    'kite5 kite5 kite2 kite3 kite3 shell5 shell5 shell5 dragon3 dragon4 knight4 knight4 mirror3 moth5'),
  legend(20, '镜中易位', '双方打出相同元素时，交换本拍总护盾',
    '镜灵亮出蚀月时，薄盾月牌能换走厚盾。反伤仍属于原主。',
    'mirror5 mirror5 mirror5 mirror3 mirror3 mirror1 dragon3 dragon3 kite5 kite5 knight0 knight4 knight4 shell5'),
  legend(25, '守誓之壁', '打出自带护盾的牌，可挡住本拍穿盾',
    '不要只靠穿盾。带上能对盾牌追加攻击的伙伴，留好火或水牌迎接断誓。',
    'knight5 knight5 knight3 knight3 knight4 shell2 shell2 shell5 kite1 kite3 moth2 moth5 mirror5 shell5'),
  legend(30, '群星回环', '跟出对手上拍的元素，拍后自己的星能回满',
    '盯住古龙上拍的元素。强化后再跟色，能连着两拍强化；也别给它同样的机会。',
    'dragon5 dragon5 dragon1 dragon2 dragon2 dragon3 dragon4 dragon4 knight4 knight5 kite5 shell5 mirror5 moth5'),
]

export function isMaster(id:number) { return legends.some(rule=>rule.id===id) }
export function enemyRecipe(id:number,master=false):string[] {
  if (master) return legends.find(entry=>entry.id===id)?.recipe.slice() || []
  const i=id-1, data=encounters[i], main=chapters[Math.floor(i/5)]?.art
  if (!main || !data) return []
  const [, ,other,move] = data
  return [0,1,2,3,4,0,1,2].map(k=>main+k)
    .concat([0,1,2,3].map(k=>other+((i+k)%5)),main+move,main+move)
}
