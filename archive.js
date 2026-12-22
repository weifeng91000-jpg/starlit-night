"use strict";
(() => {
  // engine/routes.ts
  var chapters = [
    ["雾港残灯", "火", "#ff8a76", "moth", "焚灯蛾后", "星港一夜熄了七座灯塔。最后一盏灯里，有只飞蛾衔着半枚封蜡。"],
    ["月沉盐湾", "水", "#65cfff", "shell", "溺歌蚌母", "封蜡上粘着盐花。退潮时，礁石下有人用璃歌的声音呼救。"],
    ["千羽山道", "风", "#65e4be", "kite", "裂云隼王", "海螺里藏着一根金色尾羽。沿着它指的方向，你们看见逆风而行的飞鸟。"],
    ["逆星钟楼", "月", "#b19aff", "mirror", "蚀月镜灵", "金羽卡住了钟轮。取下它的瞬间，镜子里的你们同时拔出了武器。"],
    ["白昼圣庭", "光", "#ffd77d", "knight", "空心圣骑", "镜面背后是永昼的庭院。守门人还在站岗，盔甲里却空空荡荡。"],
    ["星夜尽头", "月", "#ff86bb", "dragon", "噬星古龙", "最后一块封蜡在古龙爪下。它守着星港第一封从未送达的契约信。"]
  ].map(([name, element, color, art, boss, story], i) => ({ id: i + 1, name, element, color, art, boss, story }));
  var encounters = [
    // 敌名，策略，副系，主攻招式，战前建议
    ["偷火灯蛾", "试探", "moth", 0, "看本拍意图选牌。水、月克火，水、火克光。"],
    ["金须灰蛾", "蓄势", "moth", 1, "敌人有蓄势时会在下一拍加攻。试试先架盾，再换元素连携。"],
    ["盐翼蛾群", "续航", "shell", 4, "水牌可以把伤补回来。满血时先出护盾或蓄势牌。"],
    ["赤尾巡蛾", "追击", "mirror", 2, "留一张绝技给下一局。每局可以把一张手牌换到牌堆底。"],
    ["焚灯蛾后", "蓄势", "kite", 5, "第三拍的烈焰很猛，提前留水牌或厚盾。", "第三拍敌方攻击 +3"],
    ["浅湾珠蚌", "续航", "kite", 0, "治疗先于伤害。第一拍压血后，防备敌方立刻回潮。"],
    ["冷泉石贝", "守势", "mirror", 1, "贝壳容易积盾。月连携或穿盾技可以直接打到生命。"],
    ["裂齿海螺", "强攻", "kite", 3, "风、月都克水。把不同元素的牌交替排好。"],
    ["雾音海歌者", "反击", "mirror", 4, "反伤来自格挡，穿盾可以避开它。"],
    ["溺歌蚌母", "续航", "mirror", 5, "绯雪的风枪克水。留好穿盾技，压过最后两拍的回复。", "第三、四拍敌方各治疗 2"],
    ["山岚幼隼", "强攻", "moth", 0, "火、光克风。用赤羽战术，或让火系伙伴同行。"],
    ["斑羽猎手", "追击", "shell", 1, "敌人专攻伤者。首拍护盾能让它的追击落空。"],
    ["驮铃长隼", "蓄势", "mirror", 2, "蓄势加在下一拍。试试璃歌配绯雪，逐猎的火、光牌都克风。"],
    ["赤爪金雕", "追击", "knight", 3, "若开局被压得太狠，第一局可以让掉，保留强牌。"],
    ["裂云隼王", "追击", "knight", 5, "带上逐猎，让璃歌守住半血线。火系伙伴也能压制隼王。", "拍初我方生命 ≤13 时敌方攻击 +3"],
    ["钟摆铜镜", "反击", "shell", 0, "用风或光克制镜片。对方出反伤时，尝试切换到月。"],
    ["北塔摆偶", "守势", "knight", 3, "光盾很厚。先用水或火克光，再用月穿过剩下的盾。"],
    ["无面钟匠", "蓄势", "kite", 2, "无面钟匠会留着穿盾牌，最后一拍优先看生命差。"],
    ["倒影舞者", "反击", "mirror", 1, "把攻击打在反射上很吃亏。可换牌找穿盾，或趁机蓄势。"],
    ["蚀月镜灵", "反击", "dragon", 5, "让绯雪配紫弦，交替风月穿盾。若带璃歌，试试逐猎。", "敌方每拍格挡反伤上限 +2"],
    ["瓷甲卫士", "守势", "moth", 0, "水火克光。试试璃歌和绯雪，带上圣誓，先蓄势再用斩誓。"],
    ["烙印执旗官", "蓄势", "kite", 1, "裁决会引爆蓄势。留一张璃歌的水牌克光，再接住这一击。"],
    ["斜阳守门人", "反击", "mirror", 2, "对手这张牌带盾，绯雪的惊铃才能破阵。上一拍的余盾不算。"],
    ["神殿断剑", "强攻", "dragon", 4, "残阳遇到带盾的牌会加攻。用璃歌的白浪克火，还能回血。"],
    ["空心圣骑", "守势", "knight", 5, "首、三拍圣骑会加盾。断誓末拍多 5 攻，试试把终击牌留到那时。", "第一、三拍敌方各得 2 盾"],
    ["摘星幼龙", "连携", "shell", 0, "幼龙换色很快，给自己留两种以上的元素应对。"],
    ["焚天赤龙", "蓄势", "kite", 2, "星火会点燃蓄势。试试圣誓的壁垒，接斩誓反打。"],
    ["逆鳞白龙", "反击", "knight", 3, "看清龙鳞反射的时机再出绝技。护盾也能挡住普通伤害。"],
    ["坠星双生龙", "连携", "mirror", 1, "想好下一局需要的牌。对方若已经落败一局，就不会让局。"],
    ["噬星古龙", "连携", "dragon", 5, "试试星陨。古龙变色会加攻，留一张风或光牌防备葬星。", "敌方触发连携时额外攻击 +2"]
  ];
  function legend(id, title, field, tip, recipe) {
    const list = recipe.split(" ");
    if (list.length !== 14 || list.some((id2) => !/^(moth|shell|kite|mirror|knight|dragon)[0-5]$/.test(id2)))
      throw Error("传奇首领牌表无效");
    return Object.freeze({ id, title, field, tip, recipe: Object.freeze(list) });
  }
  var legends = [
    legend(
      5,
      "引火入灯",
      "带着蓄势出牌的一方，本拍攻击穿盾",
      "看敌方上拍的蓄势。炽翼将至时，先准备治疗或能抢下本局的爆发。",
      "moth5 moth5 moth5 moth4 moth1 moth1 moth2 shell5 shell5 mirror1 mirror3 kite2 dragon3 dragon4"
    ),
    legend(
      10,
      "满潮珠帘",
      "双方溢出的治疗全部转为护盾",
      "吞舟在满血时也会结盾。留一张穿盾牌，或先用治疗把自己的盾堆起来。",
      "shell5 shell5 shell5 shell1 shell2 dragon4 dragon3 mirror4 mirror5 knight0 knight4 knight3 kite2 kite5"
    ),
    legend(
      15,
      "借风为甲",
      "打出连携时，新蓄势同时提供等量护盾",
      "先用月或水起手，再换风蓄势。预留爆发牌，别把蓄势都留在第四拍。",
      "kite5 kite5 kite2 kite3 kite3 shell5 shell5 shell5 dragon3 dragon4 knight4 knight4 mirror3 moth5"
    ),
    legend(
      20,
      "镜中易位",
      "双方打出相同元素时，交换本拍总护盾",
      "镜灵亮出蚀月时，薄盾月牌能换走厚盾。反伤仍属于原主。",
      "mirror5 mirror5 mirror5 mirror3 mirror3 mirror1 dragon3 dragon3 kite5 kite5 knight0 knight4 knight4 shell5"
    ),
    legend(
      25,
      "守誓之壁",
      "打出自带护盾的牌，可挡住本拍穿盾",
      "不要只靠穿盾。带上能对盾牌追加攻击的伙伴，留好火或水牌迎接断誓。",
      "knight5 knight5 knight3 knight3 knight4 shell2 shell2 shell5 kite1 kite3 moth2 moth5 mirror5 shell5"
    ),
    legend(
      30,
      "群星回环",
      "跟出对手上拍的元素，拍后自己的星能回满",
      "盯住古龙上拍的元素。强化后再跟色，能连着两拍强化；也别给它同样的机会。",
      "dragon5 dragon5 dragon1 dragon2 dragon2 dragon3 dragon4 dragon4 knight4 knight5 kite5 shell5 mirror5 moth5"
    )
  ];
  function isMaster(id) {
    return legends.some((rule) => rule.id === id);
  }
  function enemyRecipe(id, master = false) {
    if (master) return legends.find((entry) => entry.id === id)?.recipe.slice() || [];
    const i = id - 1, data = encounters[i], main = chapters[Math.floor(i / 5)]?.art;
    if (!main || !data) return [];
    const [, , other, move] = data;
    return [0, 1, 2, 3, 4, 0, 1, 2].map((k) => main + k).concat([0, 1, 2, 3].map((k) => other + (i + k) % 5), main + move, main + move);
  }

  // engine/energy.ts
  var ENERGY_MAX = 3;
  var unlock = 4;
  var effects = {
    月: [{ label: "攻 +2，穿盾", attack: 2, pierce: true }, { label: "攻 +1", attack: 1 }],
    火: [{ label: "攻 +4", attack: 4 }, { label: "攻 +2", attack: 2 }],
    水: [{ label: "治疗 3，溢出转盾", heal: 3 }, { label: "治疗 2，溢出转盾", heal: 2 }],
    风: [{ label: "攻 +2，蓄势 +2", attack: 2, charge: 2 }, { label: "攻 +1，蓄势 +1", attack: 1, charge: 1 }],
    光: [{ label: "盾 +3，反伤上限 +2", shield: 3, reflect: 2 }, { label: "盾 +2，反伤上限 +1", shield: 2, reflect: 1 }]
  };
  for (const pair of Object.values(effects)) {
    pair.forEach(Object.freeze);
    Object.freeze(pair);
  }
  Object.freeze(effects);
  function after(current, spend, link) {
    return Math.min(ENERGY_MAX, current - (spend ? ENERGY_MAX : 0) + (link ? 2 : 1));
  }
  function effect(element, reduced) {
    return effects[element][reduced ? 1 : 0];
  }
  function validEnergy(value, plays) {
    return Number.isInteger(value) && value >= (plays <= 2 ? plays : 1) && value <= (plays < 2 ? plays : ENERGY_MAX);
  }
  var energy = Object.freeze({ max: ENERGY_MAX, unlock, after, effect });

  // engine/round.ts
  var HEALTH = 26;
  var TURNS = 4;
  var HAND = 6;
  function leading(p, e, extra) {
    const key2 = p.hp - e.hp || p.shield - e.shield || (extra ? extra.player - extra.enemy : 0);
    return key2 >= 0 ? "player" : "enemy";
  }
  function verdict(p, e, extra) {
    if (p.hp === e.hp && p.shield === e.shield && extra && extra.player !== extra.enemy) return "溢伤领先";
    if (p.hp === e.hp) return p.shield === e.shield ? "同分我方胜" : "护盾领先";
    return p.hp && e.hp ? "生命领先" : "生命归零";
  }
  function roundConsistent(b) {
    const { player: a, enemy: e } = b;
    const pass = b.reason === "我方让局" || b.reason === "敌方让局";
    const played = b.turn - (b.phase === "play" || pass ? 1 : 0);
    const used = a.used.length, dealt = a.hand.length + played;
    if (used !== e.used.length || a.hand.length !== e.hand.length || used < played || used > (b.round - 1) * TURNS + played || dealt < HAND - (b.round - 1) || dealt > HAND) return false;
    if (!played) {
      if (a.hp !== HEALTH || e.hp !== HEALTH || a.charge || e.charge || a.shield !== b.bonus || e.shield || a.last || e.last) return false;
    } else if (!a.last || !e.last) return false;
    if (b.phase === "play") return !!a.hp && !!e.hp && a.hand.length > TURNS - b.turn;
    if (pass) return !!a.hp && !!e.hp && b.reason === "我方让局" === (b.roundWinner === "enemy");
    return (b.turn === TURNS || !a.hp || !e.hp) && b.roundWinner === leading(a, e, b.overkill) && b.reason === verdict(a, e, b.overkill);
  }

  // engine/light.ts
  var labels = { shield: "盾", attack: "攻", charge: "蓄势", reflect: "反伤上限" };
  var rules = {
    bow: ["弦灯", "出自带蓄势的牌", "shield", 2],
    tide: ["潮灯", "实际回复生命", "charge", 2],
    edge: ["铃灯", "无盾牌迎战带盾牌", "attack", 2],
    guard: ["壁灯", "牌面盾至少 3", "reflect", 2],
    ember: ["续焰", "与自己上拍同元素", "attack", 3],
    echo: ["照影", "跟出对手上拍的元素", "shield", 3],
    moon: ["月灯", "本拍获得穿盾", "shield", 2],
    star: ["流星", "消耗星能强化", "attack", 2]
  };
  var lights = Object.freeze(
    Object.fromEntries(
      Object.entries(rules).map(([id, [name, when, stat, n]]) => {
        const amount = labels[stat] + "+" + n;
        return [id, Object.freeze({ name, text: when + "，" + amount, tag: name + " " + amount })];
      })
    )
  );

  // engine/trace.ts
  function validTrace(b, roster, catalog) {
    if (!Object.hasOwn(b, "trace")) return true;
    if (!Array.isArray(b.trace) || b.trace.length === 0 || b.trace.length !== b.player.used.length || b.trace.length !== b.enemy.used.length || b.trace.length > 3 * TURNS) return false;
    const available3 = new Set(roster);
    let round = 0, turn = 0, count = HAND, swaps = 0;
    let ours = 0, theirs = 0, last = "", rival = "";
    let rest = [];
    for (const [i, row] of b.trace.entries()) {
      if (!row || typeof row !== "object" || Array.isArray(row) || Object.keys(row).length !== 4 || !Number.isInteger(row.round) || row.round < 1 || row.round < round || row.round > b.round || !Number.isInteger(row.turn) || row.turn < 1 || row.turn > TURNS || typeof row.boost !== "boolean" || row.boost && (b.version === 1 || i < 2) || !Array.isArray(row.hand)) return false;
      if (row.round !== round) {
        const delta = row.round - round;
        count = Math.min(HAND, count + 3 * delta);
        turn = 0;
        swaps = 0;
        last = rival = "";
        rest = [];
        round = row.round;
      }
      const card2 = b.player.used[i];
      if (!card2 || ++turn !== row.turn || row.hand.length !== count || new Set(row.hand).size !== count || !row.hand.includes(card2) || !row.hand.every((x) => typeof x === "string" && available3.has(x))) return false;
      for (const [j, held] of rest.entries()) if (row.hand[j] !== held && ++swaps > 1) return false;
      if (b.version >= 2) {
        const own = catalog[card2]?.element;
        const foe = catalog[b.enemy.used[i] || ""]?.element;
        if (!own || !foe || row.boost && ours !== energy.max) return false;
        const loop = b.master && b.stageId === 30;
        ours = loop && own === rival ? energy.max : energy.after(ours, row.boost, !!last && own !== last);
        theirs = loop && foe === last ? energy.max : energy.after(theirs, theirs === energy.max, !!rival && foe !== rival);
        last = own;
        rival = foe;
      }
      available3.delete(card2);
      rest = row.hand.filter((x) => x !== card2);
      count--;
    }
    const pass = b.reason === "我方让局" || b.reason === "敌方让局";
    const inRound = b.turn - (b.phase === "play" || pass ? 1 : 0);
    if ((round === b.round ? turn : 0) !== inRound) return false;
    if (round === b.round) {
      for (const [j, held] of rest.entries()) if (b.player.hand[j] !== held) swaps++;
      if (swaps > (b.swapped ? 1 : 0)) return false;
    }
    if (b.version >= 2 && (ours !== b.player.energy || theirs !== b.enemy.energy)) return false;
    return Math.min(HAND, count + 3 * (b.round - round)) === b.player.hand.length;
  }

  // engine/duet.ts
  var patterns = [
    {
      id: 12,
      name: "潮汐弦音",
      element: "水",
      attack: 6,
      shield: 2,
      branches: { 月: { attack: 5, pierce: true }, 水: { shield: 5, reflect: 5 } }
    },
    {
      id: 13,
      name: "飞花逐月",
      element: "月",
      attack: 7,
      shield: 1,
      branches: { 风: { attack: 5 }, 月: { shield: 5, charge: 5 } }
    },
    {
      id: 23,
      name: "回雪涌泉",
      element: "风",
      attack: 6,
      shield: 2,
      branches: { 风: { attack: 5, charge: 3 }, 水: { heal: 5 } }
    }
  ];
  var duetIds = patterns.map((o) => o.id);
  function duetCrew(id) {
    return duetIds.includes(id) ? [Math.floor(id / 10), id % 10] : [];
  }
  function teamDuet(team) {
    if (!team || team.length !== 2) return 0;
    const [first, second] = team;
    if (!Number.isInteger(first) || !Number.isInteger(second) || !first || !second || first > 3 || second > 3 || first < 1 || second < 1) return 0;
    const id = 10 * Math.min(first, second) + Math.max(first, second);
    return duetIds.includes(id) ? id : 0;
  }
  function bonusName(b) {
    return [
      b.attack && "攻+" + b.attack,
      b.shield && "盾+" + b.shield,
      b.heal && "治疗" + b.heal,
      b.pierce && "穿盾",
      b.charge && "蓄势+" + b.charge,
      b.reflect && "反伤上限" + b.reflect
    ].filter(Boolean).join(" ");
  }
  var available = new Map(patterns.map((o) => [o.id, o]));
  function echoOpen(st, id) {
    const looks = id === 1 ? ["field", "night", "gala"] : ["field", "night"];
    const cleared = st.campaign?.cleared ?? 0, dawn = !!st.dawns?.[id];
    const ending = Object.values(st.endings || {}).some((entry) => entry?.id === id);
    const album = [0, 1, 2].some((k) => st.afterhours?.[id]?.album?.[k]);
    const letter = looks.some((look) => [0, 1].some((k) => st.letters?.[id + "-" + look + "-" + k] === true));
    const open = globalThis.StarportRules?.("story.echo", { cleared, dawn, ending, album, letter });
    return typeof open === "boolean" ? open : cleared >= 5 || dawn || ending || album || letter;
  }
  function duetOpen(st, id) {
    return duetIds.includes(id) && duetCrew(id).every((n) => st.pool?.owned?.includes(n) && echoOpen(st, n));
  }
  function heard(st, id) {
    return duetCrew(id).filter((n) => st.chords?.includes(id * 10 + n));
  }
  function validSongs(st) {
    const log = st.chords;
    return Array.isArray(log) && log.length <= 6 && new Set(log).size === log.length && Array.from(log).every((v) => {
      const id = Math.floor(v / 10);
      return Number.isInteger(v) && duetCrew(id).includes(v % 10) && duetOpen(st, id);
    });
  }
  function validDuet(st, id, team) {
    return !!id && teamDuet(team) === id && (!st || duetOpen(st, id) && heard(st, id).length > 0);
  }

  // engine/encore.ts
  var scenes = [
    {
      code: 120,
      stage: 25,
      deck: "oath",
      seed: 82,
      prefix: ["h22", "oath2"],
      skill: "h13",
      topic: "月渡",
      hint: "让月光落在潮水前面。受伤后再调动星能。",
      note: "踏月回身先挡裁决。末拍合奏穿盾，连携与水系强化合计回复 6 点。"
    },
    {
      code: 121,
      stage: 19,
      deck: "glass",
      seed: 16,
      prefix: ["glass1", "h24"],
      skill: "h23",
      topic: "回潮",
      hint: "上一拍是水。先接住这一击，让对手的力量原路折返。",
      note: "强化潮汐弦音挡 7 反 5，逼对手改出逆弦。最后用白浪守住 3 点生命优势。"
    },
    {
      code: 130,
      stage: 13,
      deck: "wing",
      seed: 64,
      prefix: ["h13", "h31"],
      skill: "h32",
      topic: "铃风",
      hint: "让狐铃先响。风系强化带来的蓄势，下一拍才能用上。",
      note: "强化惊铃破阵、蓄势。紧接风的月牌同时触发连携与合奏，穿盾打出 19 点伤害。"
    },
    {
      code: 131,
      stage: 7,
      deck: "tide",
      seed: 68,
      prefix: ["h34", "h12"],
      skill: "h11",
      topic: "弦外",
      hint: "月后再接月，换取这一拍的盾和下一箭的力量。",
      note: "飞花逐月接月，多 5 盾和 5 蓄势。把强化留给最后一箭。"
    },
    {
      code: 230,
      stage: 10,
      deck: "tide",
      seed: 59,
      prefix: ["h31", "tide0"],
      skill: "h22",
      topic: "凝珠",
      hint: "先用水幕吃下巨浪，再借风疗伤。",
      note: "水幕打不穿盾，却挡住了 6 点伤害。合奏接水回复 5 点，强化多出的 2 攻刚好逆转。"
    },
    {
      code: 231,
      stage: 24,
      deck: "oath",
      seed: 31,
      prefix: ["oath0", "h32"],
      skill: "h23",
      topic: "追雪",
      hint: "不要白费刚才那阵风。把星能和合奏的蓄势叠在一起。",
      note: "强化回雪涌泉，把 5 蓄势交给白浪。末拍回复 5 点，扛过反伤，剩 1 点生命。"
    }
  ];
  var key = (n) => Math.floor(n / 10);
  var get = (code) => scenes.find((s) => s.code === code);
  var available2 = (st, code) => !!get(code) && duetOpen(st, key(code)) && !!heard(st, key(code)).length;
  function validEncores(st) {
    const list = st.encores;
    return Array.isArray(list) && list.length <= scenes.length && new Set(list).size === list.length && Array.from(list).every((n) => Number.isInteger(n) && available2(st, n));
  }

  // engine/homeward.ts
  var scenes2 = [
    {
      code: 11,
      title: "下一支箭",
      place: "望潮栈桥",
      condition: "让紫弦带着蓄势接异色牌",
      tip: "同一局先出「听潮」或「轻羽」，下一拍出紫弦的月牌。起手顺序很重要。",
      match: ({ f, c }) => f.player.charge > 0 && !!f.player.last && f.player.last !== c.element
    },
    {
      code: 12,
      title: "借一段月光",
      place: "弓坊阁楼",
      condition: "紫弦出牌时挡下至少 3 点伤害",
      tip: "「踏月回身」能加 5 盾。等对手亮出不穿盾的重击，再接招。也可以留盾到下一拍。",
      match: ({ out }) => out.player.blocked >= 3
    },
    {
      code: 21,
      title: "浪尖上的名字",
      place: "旧船坞",
      condition: "璃歌同拍回复至少 3 生命并造成伤害",
      tip: "受伤后换色接璃歌的水牌。注意别让对手的盾吃掉整次攻击，回满后的溢出不计。",
      match: ({ out }) => out.player.heal >= 3 && out.player.damage > 0
    },
    {
      code: 22,
      title: "灯还开着",
      place: "灯塔值班室",
      condition: "璃歌用带盾的牌挡下至少 4 点伤害",
      tip: "「珍珠水幕」能加 6 盾。对手的攻击要足够重，穿盾攻击无法格挡。",
      match: ({ out, c }) => c.shield > 0 && out.player.blocked >= 4
    },
    {
      code: 31,
      title: "雪地里的两行脚印",
      place: "山顶初雪",
      condition: "用绯雪的牌赢下一局",
      tip: "不必等到决胜局。把「千樱吹雪」留在第四拍，或用枪技提早击倒对手。",
      match: ({ out }) => out.winner === "player"
    },
    {
      code: 32,
      title: "她藏起的那枚铃",
      place: "山茶小径",
      condition: "用绯雪的枪技触发一次破阵",
      tip: "等敌人的出牌带盾，用「惊铃」或「千樱吹雪」反打。只有上拍留盾时无法触发。",
      match: ({ f, c }) => !!c.riposte && f.intent.shield > 0
    }
  ];
  var byCode = (code) => scenes2.find((s) => s.code === code);
  var lead = (code) => Math.floor(code / 10);
  var slot = (code) => code % 10 === 1 ? "arc" : "bay";
  var variant = (hero2, k) => hero2 * 10 + (k === "arc" ? 1 : 2);
  var integer = (n, top) => Number.isInteger(n) && n > 0 && n <= top;
  var skillKey = (k) => k === "echo" || k === "vow" || k === "arc" || k === "bay";
  function readHome(st, hero2, key2) {
    return !!st.homeward?.some((a) => a.code === variant(hero2, key2) && a.answers?.length);
  }
  function validHome(st, cards2) {
    const log = st.homeward;
    if (!Array.isArray(log) || log.length > 6) return false;
    const seen = /* @__PURE__ */ new Set();
    for (const a of log) {
      if (!a || typeof a !== "object" || Array.isArray(a) || Object.keys(a).length !== 6 || !byCode(a.code) || seen.has(a.code) || !integer(a.stage, st.campaign?.cleared || 0) || !integer(a.round, 3) || !integer(a.turn, 4) || typeof a.move !== "string") return false;
      const hero2 = lead(a.code), card2 = cards2[a.move];
      if (!st.pool.owned.includes(hero2) || card2?.hero !== hero2 || a.code === 32 && !card2.riposte || (st.campaign?.cleared || 0) < 3 || slot(a.code) === "bay" && (st.campaign?.cleared || 0) < 7 && (!seen.has(hero2 * 10 + 1) || !log.find((prior) => prior.code === hero2 * 10 + 1)?.answers.length) || a.code === 11 && a.turn === 1 || a.code === 22 && !card2.shield) return false;
      if (/^s[123][ab]$/.test(a.move)) {
        const previous = variant(hero2, a.move.endsWith("a") ? "arc" : "bay");
        if (!seen.has(previous) || !log.find((row) => row.code === previous)?.answers.length) return false;
      }
      if (!Array.isArray(a.answers) || a.answers.length > 2 || new Set(a.answers).size !== a.answers.length || !Array.from(a.answers).every((i) => i === 1 || i === 2)) return false;
      seen.add(a.code);
    }
    return true;
  }

  // engine/keepsake.ts
  var sites = [
    { title: "七灯夜渡", hero: 1 },
    { title: "珠泉月汐", hero: 2 },
    { title: "飞铃云渡", hero: 3 },
    { title: "停摆镜厅", hero: 1 },
    { title: "执旗晴庭", hero: 3 },
    { title: "归信星河", hero: 2 }
  ];
  var minimum = 3;
  var range = (n, max) => Number.isInteger(n) && n > 0 && n <= max;
  var belongs = (c, n) => Math.ceil(n / 5) === c;
  function unlock2(book, c) {
    return range(c, 6) && book.cleared >= c * 5 && (book.seals || []).filter((n) => belongs(c, n)).length >= minimum;
  }
  function describe(book, c) {
    if (!range(c, sites.length)) return null;
    const site = sites[c - 1];
    const ids = Array.from({ length: 5 }, (_, i) => 5 * c - 4 + i);
    const seals = ids.filter((n) => book.seals?.includes(n));
    const count = seals.length;
    const open = unlock2(book, c);
    const boss = book.cleared >= c * 5;
    const replies = open ? (book.notes || []).filter((n) => Math.floor(n / 10) === c).map((n) => n % 10) : [];
    const todo = [!boss ? "通关 " + c + "-5" : "", count < minimum ? "再获 " + (minimum - count) + " 枚本章星印" : ""].filter(Boolean);
    return {
      ...site,
      chapter: c,
      garden: c + 3,
      ids,
      seals,
      count,
      boss,
      open,
      replies,
      last: replies.at(-1) || 0,
      complete: count === 5,
      reason: todo.join("，")
    };
  }
  function all(book) {
    return sites.map((_, i) => describe(book, i + 1));
  }
  function validSeals(book) {
    return book.seals === void 0 || Array.isArray(book.seals) && book.seals.length <= 30 && new Set(book.seals).size === book.seals.length && book.seals.every((n) => range(n, Math.min(30, book.cleared)));
  }
  function validNote(book, id) {
    return Number.isSafeInteger(id) && range(id % 10, 2) && unlock2(book, Math.floor(id / 10));
  }
  function validNotes(book) {
    return validSeals(book) && (book.notes === void 0 || Array.isArray(book.notes) && book.notes.length <= 12 && new Set(book.notes).size === book.notes.length && book.notes.every((n) => validNote(book, n)));
  }
  function absorb(book, save) {
    if (Array.isArray(save.seals)) {
      const seals = [...new Set(save.seals.filter((n) => range(n, Math.min(30, book.cleared))))];
      if (seals.length) book.seals = seals;
    }
    if (Array.isArray(save.notes)) {
      const notes = [...new Set(save.notes.filter((id) => validNote(book, id)))];
      if (notes.length) book.notes = notes;
    }
  }
  function respond(book, c, reply) {
    if (!range(reply, 2) || !unlock2(book, c)) return false;
    const n = c * 10 + reply;
    if (book.notes?.includes(n)) return false;
    (book.notes ??= []).push(n);
    return true;
  }
  var keepsake = Object.freeze({ describe, all, minimum, respond, absorb, valid: validNotes });

  // engine/weave.ts
  var deckUnlocks = Object.freeze({ dawn: 0, cinder: 1, tide: 5, wing: 10, glass: 15, oath: 20, nova: 25 });
  var mixUnlock = 10;
  function unlocked(id, cleared) {
    return typeof id === "string" && Object.hasOwn(deckUnlocks, id) && deckUnlocks[id] <= cleared;
  }
  function slot2(index) {
    return index === 0 || index === 1 || index === 2;
  }
  function makeMix(deck2, keep, sub, omit, cleared) {
    if (typeof cleared !== "number" || !Number.isSafeInteger(cleared) || cleared < mixUnlock || !unlocked(deck2, cleared) || !unlocked(sub, cleared) || sub === deck2 || !slot2(keep) || !slot2(omit))
      return null;
    return [deck2 + keep, sub + (omit === 0 ? 1 : 0), sub + (omit === 2 ? 1 : 2)];
  }
  function mixInfo(deck2, mix, cleared) {
    if (!Array.isArray(mix) || mix.length !== 3) return null;
    const [a, b, c] = mix;
    if (typeof a !== "string" || typeof b !== "string" || typeof c !== "string") return null;
    const sub = b.slice(0, -1), keep = Number(a.at(-1)), omit = 3 - Number(b.at(-1)) - Number(c.at(-1));
    const check = makeMix(deck2, keep, sub, omit, cleared);
    return check && check[0] === a && check[1] === b && check[2] === c ? { sub, keep, omit } : null;
  }
  function validMix(deck2, mix, cleared) {
    return mixInfo(deck2, mix, cleared) !== null;
  }
  function sameMix(p, b) {
    if (p.mix === void 0 && b.mix === void 0) return true;
    const { deck: deck2, cleared, mix } = p, copy = b.mix;
    return b.startCleared === cleared && deck2 === b.deck && validMix(deck2, mix, cleared) && validMix(deck2, copy, cleared) && mix.every((id, i) => copy[i] === id);
  }

  // engine/catalog.js
  var cards = /* @__PURE__ */ Object.create(null);
  function card(id, hero2, kind, element, name, attack, shield = 0, heal = 0, effects2 = {}) {
    const { pierce, charge, reflect, hunt, burst, finish, riposte } = effects2;
    const desc = [
      pierce && "穿盾",
      charge && "蓄势 +" + charge,
      reflect && "格挡反伤至多 " + reflect,
      hunt && "目标已受伤时攻 +" + hunt,
      burst && "有蓄势时攻 +" + burst,
      finish && "第 4 拍攻 +" + finish,
      riposte && "对方出牌带盾时攻 +" + riposte
    ].filter(Boolean).join(" · ");
    const effect2 = desc || (heal && shield ? "先治疗并加盾，再攻击" : heal ? "先治疗，再攻击" : shield ? "先加盾，再攻击" : "直接攻击");
    return cards[id] = { id, hero: hero2, kind, element, name, attack, shield, heal, desc: effect2, ...effects2 };
  }
  var heroes = {};
  function hero(id, name, element, weapon, desc, moves) {
    const list = moves.map((args, i) => card("h" + id + (i + 1), id, i === 4 ? "绝技" : "技能", element, ...args));
    heroes[id] = { id, name, element, weapon, desc, skill: list[4].name, cards: list };
  }
  hero(1, "紫弦", "月", "星月长弓", "拉弓蓄势，贯穿护盾", [
    ["听风引弦", 5, 2, 0, { charge: 3 }],
    ["弧光箭", 7, 0, 0, { pierce: true }],
    ["踏月回身", 4, 5],
    ["追星连珠", 6, 0, 0, { hunt: 3 }],
    ["弦月穿心", 9, 0, 0, { burst: 3, pierce: true }]
  ]);
  hero(2, "璃歌", "水", "潮汐法杖", "水幕抗伤，回流治疗", [
    ["听潮", 5, 3, 0, { charge: 2 }],
    ["珍珠水幕", 4, 6],
    ["白浪", 7, 0, 2],
    ["摇篮曲", 5, 0, 4],
    ["潮歌回响", 7, 2, 4]
  ]);
  hero(3, "绯雪", "风", "长柄刃枪", "识破盾势，踏风突刺", [
    ["迎风架枪", 4, 4, 0, { charge: 2 }],
    ["惊铃", 6, 2, 0, { riposte: 3 }],
    ["落樱刺", 6, 1, 0, { pierce: true }],
    ["踏枝", 5, 0, 0, { charge: 4 }],
    ["千樱吹雪", 9, 0, 0, { pierce: true, riposte: 4 }]
  ]);
  hero(4, "焰姬", "火", "龙首权杖", "攒下龙炎，在第四拍落陨星", [
    ["余烬", 6, 1, 0, { charge: 3 }],
    ["龙鳞", 5, 5],
    ["焚风", 8, 0, 0, { hunt: 2 }],
    ["点燃龙星", 5, 2, 0, { charge: 4 }],
    ["赤龙天陨", 10, 0, 0, { finish: 5 }]
  ]);
  hero(5, "绛雪", "火", "徒手火术", "用火印蓄势，再引爆红莲", [
    ["掌心火印", 4, 2, 0, { charge: 4 }],
    ["流火", 6, 0, 0, { burst: 4 }],
    ["双印", 5, 1, 0, { charge: 3 }],
    ["并蒂莲", 5, 4, 0, { burst: 2 }],
    ["红莲焚心", 8, 0, 0, { burst: 6 }]
  ]);
  hero(6, "瑶光", "月", "月轮法杖", "展开月镜，格挡并反击", [
    ["碎月", 6, 2, 0, { reflect: 2 }],
    ["满镜", 3, 5, 0, { reflect: 4 }],
    ["幻影", 5, 2, 0, { charge: 3 }],
    ["镜光回旋", 7, 0, 2],
    ["月蚀之镜", 5, 6, 0, { reflect: 6 }]
  ]);
  hero(7, "夜莺", "风", "翡翠匕首", "先伤敌，再逐拍追击", [
    ["飞刃", 6, 0, 0, { pierce: true, charge: 2 }],
    ["折返", 5, 3, 0, { hunt: 2 }],
    ["双刃合击", 6, 0, 0, { hunt: 4 }],
    ["影袭", 4, 5, 0, { hunt: 1 }],
    ["疾风连斩", 7, 0, 0, { hunt: 6 }]
  ]);
  hero(8, "艾琳", "光", "双手大剑", "举剑格挡，蓄势重劈", [
    ["剑脊格挡", 3, 6, 0, { charge: 2 }],
    ["巡礼", 6, 4],
    ["金辉", 5, 1, 0, { charge: 4 }],
    ["黎明重斩", 7, 0, 0, { burst: 4 }],
    ["圣辉守誓", 7, 6, 0, { burst: 2 }]
  ]);
  for (const t of patterns) {
    const choices = Object.entries(t.branches).map(([element, b]) => "前" + element + " " + bonusName(b));
    card("pair" + t.id, 0, "合奏", t.element, t.name, t.attack, t.shield, 0, { pair: t.id, desc: choices.join(" · ") });
  }
  var special = {
    1: {
      echo: card("s1e", 1, "结契", "月", "叩窗鸣镝", 5, 0, 0, { pierce: true, charge: 4 }),
      vow: card("s1v", 1, "结契", "月", "北塔双星", 5, 0, 0, { burst: 6 }),
      arc: card("s1a", 1, "结契", "月", "断潮一矢", 4, 0, 0, { pierce: true, riposte: 4 }),
      bay: card("s1b", 1, "结契", "月", "弦上月", 3, 4, 0, { reflect: 3 })
    },
    2: {
      echo: card("s2e", 2, "结契", "水", "许愿潮音", 2, 0, 4, { charge: 3 }),
      vow: card("s2v", 2, "结契", "水", "银螺回声", 3, 3, 0, { reflect: 3 }),
      arc: card("s2a", 2, "结契", "水", "逐浪急歌", 3, 0, 0, { hunt: 4, charge: 3 }),
      bay: card("s2b", 2, "结契", "水", "长明小调", 3, 4, 3)
    },
    3: {
      echo: card("s3e", 3, "结契", "风", "山茶破阵", 5, 0, 0, { pierce: true, riposte: 4 }),
      vow: card("s3v", 3, "结契", "风", "归铃一枪", 5, 0, 0, { finish: 6 }),
      arc: card("s3a", 3, "结契", "风", "踏雪破晓", 5, 0, 0, { burst: 5 }),
      bay: card("s3b", 3, "结契", "风", "护花铃", 3, 5, 0, { riposte: 3 })
    }
  };
  var decks = [];
  function deck(id, name, color, desc, moves) {
    decks.push({ id, name, color, unlock: deckUnlocks[id], desc, cards: moves.map((args, i) => card(id + i, 0, "战术", ...args)) });
  }
  deck("dawn", "晨星", "#ffd77d", "攻守均衡，补足水月缺少的元素", [
    ["光", "启明星", 5, 4],
    ["风", "轻羽", 5, 1, 0, { charge: 3 }],
    ["火", "焰信", 8],
    ["光", "晨曦", 5, 2, 2]
  ]);
  deck("cinder", "赤羽", "#ff8a76", "交替风火，蓄势接爆发", [
    ["风", "热风", 5, 1, 0, { charge: 4 }],
    ["火", "火羽", 7, 0, 0, { burst: 4 }],
    ["风", "卷云", 6, 3],
    ["火", "焰落", 7, 0, 0, { finish: 5 }]
  ]);
  deck("tide", "潮镜", "#65cfff", "水月回转，穿盾后回复生命", [
    ["月", "映海", 7, 2, 0, { pierce: true }],
    ["水", "涌泉", 6, 1, 4],
    ["水", "潮墙", 4, 6, 0, { charge: 2 }],
    ["月", "落珠", 8, 0, 0, { burst: 4 }]
  ]);
  deck("wing", "逐猎", "#65e4be", "以穿盾开场，瞄准伤敌追击", [
    ["风", "穿叶", 7, 1, 0, { pierce: true, charge: 2 }],
    ["光", "光矢", 6, 2, 0, { hunt: 4 }],
    ["火", "烙痕", 8, 0, 0, { hunt: 4 }],
    ["风", "鹰落", 7, 0, 0, { hunt: 5 }]
  ]);
  deck("glass", "折光", "#b19aff", "架盾反伤，也能针对敌盾反打", [
    ["月", "倒影", 5, 5, 0, { reflect: 4 }],
    ["风", "折羽", 7, 2, 0, { riposte: 4, pierce: true }],
    ["光", "镜阵", 5, 6, 0, { reflect: 5 }],
    ["水", "回光", 6, 3, 3]
  ]);
  deck("oath", "圣誓", "#ffcf83", "攒盾蓄力，守到最后一拍", [
    ["光", "壁垒", 4, 7, 0, { charge: 3 }],
    ["月", "斩誓", 9, 0, 0, { burst: 4, pierce: true }],
    ["火", "金焰", 7, 4, 0, { charge: 1 }],
    ["光", "长夜将尽", 8, 3, 0, { finish: 6 }]
  ]);
  deck("nova", "星陨", "#ff86bb", "风火蓄势，连携引爆终局", [
    ["风", "星轨", 7, 2, 0, { charge: 4 }],
    ["火", "赤曜", 8, 0, 0, { burst: 5, charge: 2 }],
    ["月", "彗尾", 9, 1, 0, { pierce: true, hunt: 4 }],
    ["光", "群星落幕", 8, 4, 0, { finish: 6 }]
  ]);
  var deckBy = Object.fromEntries(decks.map((d) => [d.id, d]));
  var keepsakes = [];
  function keepsake2(id, hero2, place, skill, stories, [element, name, attack, shield, heal, desc]) {
    const move = card("r" + id, 0, "信物", element, name, attack, shield, heal, { owner: hero2, venue: id, desc });
    const requirement = "收录" + heroes[hero2].name + "·" + place + "任一主线结局";
    const ends = Object.keys(stories).map(Number);
    keepsakes.push({ id, name, hero: hero2, place, skill, stories, requirement, ends, card: move });
  }
  keepsake2(
    8,
    1,
    "镜潮灯舟",
    "同舟",
    {
      11: "天亮时，船绳还系着。她披着你的衬衫，朝岸上喊了声「两碗」。",
      12: "绳结松开了，窗边两张凳子却挨在一起。她连筷子都替你留了一双。"
    },
    ["光", "灯舟绳结", 6, 4, 0, "本拍敌攻 ≥10 时，敌攻 −5"]
  );
  keepsake2(
    13,
    1,
    "蔷薇舞厅",
    "错拍",
    {
      16: "最后八小节，你们都忘了数拍子。合影上，她给你的名字留了位置。",
      17: "舞票和那只长手套收在一起。周四，还欠她最后一步。"
    },
    ["火", "蔷薇舞票", 8, 1, 0, "第 3 拍敌攻 −5，封住敌方新蓄势"]
  );
  keepsake2(
    18,
    1,
    "北塔天文台",
    "双星",
    {
      21: "两行墨迹叠在双星邮戳下。你们写的都是「回来以后，一起吃晚饭」。",
      22: "她在北塔练了一晚你的名字。下封信的抬头，终于可以省去「团长」。"
    },
    ["月", "双星邮戳", 8, 3, 0, "克制时追加 5 点无视护盾的伤害"]
  );
  keepsake2(
    32,
    2,
    "海底剧场",
    "和声",
    {
      33: "票根泡皱了，她却说下次还认。唱低半个调的那句，她也记进了谱里。",
      34: "散场后，贝壳都翻了过去。她贴在你耳边的声音，只有你记得。"
    },
    ["水", "银螺票根", 7, 0, 5, "溢出的治疗转为等量护盾，含连携"]
  );
  keepsake2(
    38,
    3,
    "夏夜祭",
    "识破",
    {
      39: "你松开红线，牵住她的手。铃铛一响，全山都知道你们一起来了。",
      40: "红线收进了匣子。明晚换你先开口，这回连赌约都省了。"
    },
    ["风", "红线铃铛", 7, 4, 0, "敌方穿盾时，封住穿盾并加 5 攻"]
  );
  var relicBy = Object.fromEntries(keepsakes.map((item) => [item.id, item]));
  var families = {};
  function family(art, moves) {
    families[art] = moves.map((args, i) => card(art + i, 0, "敌技", ...args));
  }
  family("moth", [
    ["火", "火星", 5, 1],
    ["火", "偷焰", 4, 1, 0, { charge: 3 }],
    ["火", "扑灯", 6, 0, 0, { burst: 3 }],
    ["光", "磷粉", 4, 4],
    ["光", "金茧", 5, 3, 0, { charge: 2 }],
    ["火", "炽翼", 8, 1, 0, { burst: 3 }]
  ]);
  family("shell", [
    ["水", "盐雾", 5, 1, 2],
    ["水", "含珠", 4, 4, 0, { charge: 2 }],
    ["水", "溺歌", 6, 0, 4],
    ["月", "贝齿", 6, 1, 0, { pierce: true }],
    ["月", "沉璧", 5, 3, 0, { reflect: 2 }],
    ["水", "吞舟", 7, 2, 4]
  ]);
  family("kite", [
    ["风", "裂羽", 6, 1, 0, { pierce: true }],
    ["风", "飞翎", 6, 0, 0, { hunt: 4 }],
    ["风", "盘旋", 5, 3, 0, { charge: 3 }],
    ["火", "赤爪", 7, 0, 0, { hunt: 3 }],
    ["光", "遮日", 6, 4],
    ["风", "破云俯冲", 8, 0, 0, { hunt: 5 }]
  ]);
  family("mirror", [
    ["月", "碎镜", 6, 3, 0, { reflect: 2 }],
    ["月", "镜中人", 5, 5, 0, { reflect: 4 }],
    ["月", "逆弦", 8, 0, 0, { pierce: true }],
    ["光", "折射", 5, 5, 0, { charge: 2 }],
    ["水", "月井", 6, 1, 3],
    ["月", "蚀月", 7, 5, 0, { reflect: 5 }]
  ]);
  family("knight", [
    ["光", "圣铠", 5, 6, 0, { charge: 2 }],
    ["光", "裁决", 7, 2, 0, { burst: 4 }],
    ["光", "昼光", 6, 3, 0, { reflect: 3 }],
    ["风", "开道", 6, 3, 0, { charge: 3 }],
    ["火", "残阳", 8, 1, 0, { riposte: 4 }],
    ["光", "断誓", 9, 3, 0, { finish: 5 }]
  ]);
  family("dragon", [
    ["月", "龙牙", 8, 1, 0, { pierce: true, hunt: 2 }],
    ["风", "折空", 6, 3, 0, { charge: 3 }],
    ["火", "星火", 8, 1, 0, { burst: 4 }],
    ["光", "古鳞", 6, 5, 0, { reflect: 3 }],
    ["水", "衔潮", 7, 1, 4],
    ["月", "葬星", 9, 2, 0, { pierce: true, finish: 4 }]
  ]);

  // engine/archive.js
  (() => {
    "use strict";
    const maxBytes = 1024 * 1024;
    const host = window;
    const format = "scarlet-save";
    const names = ["", "紫弦", "璃歌", "绯雪"];
    const endings = [[], [11, 12, 16, 17, 21, 22], [33, 34], [39, 40]];
    const openings = [0, 3, 30, 36];
    const morning = { 33: "舞台", 34: "盐泉", 39: "烟花", 40: "月见" };
    const loot = [[], ["item"], ["shell", "protect"], ["first", "rope"]];
    const venues = [
      [8, 12],
      [13, 17],
      [18, 25],
      [32, 35],
      [38, 41]
    ];
    const rank = ["", "SSR", "SSR", "SSR", "UR", "SR", "SR", "SR", "SR"];
    const baseMaps = "runs battles dawns visits trained endings bonds xp moves viewed branches outfits letters lastNote";
    const reserveCards = { 4: "h44", 5: "h54", 6: "h62", 7: "h74", 8: "h84" };
    const collections = { logbook: [64, "目标奖励"], cinema: [64, "短片"], puzzles: [18, "残局"] };
    const own = (x, k) => Object.prototype.hasOwnProperty.call(x, k);
    const record = (x) => !!x && typeof x === "object" && !Array.isArray(x);
    const int = (x, min = 0, max = Number.MAX_SAFE_INTEGER - 1) => Number.isSafeInteger(x) && x >= min && x <= max;
    const bool = (x) => typeof x === "boolean";
    const list = (x, n) => Array.isArray(x) && x.length <= n;
    const unique = (x) => new Set(x).size === x.length;
    const count = (o) => Object.values(o || {}).filter(Boolean).length;
    function requireData(test, message = "存档内容不完整或格式不正确") {
      if (!test) throw new Error(message);
    }
    function size(text) {
      requireData(typeof text === "string" && text.length, "请选择有效的存档文件");
      const tooBig = "存档超过 1 MB，请选择游戏导出的文件";
      requireData(text.length <= maxBytes, tooBig);
      let bytes = 0;
      for (const c of text) {
        const n = c.codePointAt(0);
        bytes += n < 128 ? 1 : n < 2048 ? 2 : n < 65536 ? 3 : 4;
        requireData(bytes <= maxBytes, tooBig);
      }
      return text;
    }
    function fieldCount(text) {
      let n = 0, quoted = false;
      for (let i = 0; i < text.length; i++) {
        if (quoted && text[i] === "\\") i++;
        else if (text[i] === '"') quoted = !quoted;
        else if (!quoted && text[i] === ":") n++;
      }
      return n;
    }
    function clean(x, counter, depth = 0) {
      requireData(depth <= 16, "存档层级异常");
      if (typeof x === "string") {
        requireData(
          x.length <= 768 && !/[<>&\u0000-\u001f\u007f\u202a-\u202e\u2066-\u2069]|(?:java|vb)script\s*:|data\s*:|\bon[a-z]+\s*=|\b(?:alert|eval|Function)\s*\(/i.test(
            x
          ),
          "存档包含异常文字，已停止导入"
        );
        return x;
      }
      if (Array.isArray(x)) {
        requireData(x.length <= 1024, "存档列表过长");
        return x.map((v) => clean(v, counter, depth + 1));
      }
      if (record(x)) {
        const out = {};
        const keys = Object.keys(x);
        requireData(keys.length <= 128, "存档字段过多");
        counter.fields += keys.length;
        for (const k of keys) {
          requireData(
            /^[a-zA-Z0-9-]{1,48}$/.test(k) && k !== "prototype" && k !== "toJSON" && !own(Object.prototype, k),
            "存档包含不支持的字段名"
          );
          out[k] = clean(x[k], counter, depth + 1);
        }
        return out;
      }
      requireData(x === null || bool(x) || Number.isFinite(x));
      return x;
    }
    function shape(o, keys) {
      requireData(record(o));
      const known = keys.split(" ");
      requireData(
        Object.keys(o).every((k) => known.includes(k)),
        "存档含当前版本不认识的字段，请使用导出时的游戏版本"
      );
    }
    function map(o, max, check, min = 1) {
      requireData(record(o));
      for (const [k, v] of Object.entries(o)) {
        requireData(String(+k) === k && int(+k, min, max), "存档中的编号无效");
        check(v, +k);
      }
    }
    function pool(s) {
      const fail = "召唤记录或契约信余额无效";
      shape(s, "tickets owned copies draws rates srStreak noUR history quick");
      requireData(
        int(s.tickets) && int(s.draws) && list(s.owned, 8) && unique(s.owned) && s.owned.includes(1) && s.owned.includes(2) && s.owned.every((id) => int(id, 1, 8)),
        fail
      );
      map(s.copies, 8, (n, id) => requireData(s.owned.includes(id) && int(n, 0, s.draws), fail));
      requireData(Object.values(s.copies).reduce((sum, n) => sum + n, 0) <= s.draws, fail);
      requireData(
        int(s.srStreak, 0, Math.min(s.draws, 9)) && int(s.noUR, s.srStreak, Math.min(s.draws, 19)) && list(s.history, 40) && s.history.length === Math.min(40, s.draws),
        fail
      );
      if (own(s, "quick")) requireData(bool(s.quick), fail);
      shape(s.rates, "UR SSR SR");
      const rates = ["UR", "SSR", "SR"].map((k) => s.rates[k]);
      requireData(
        rates.every((n) => Number.isFinite(n) && n >= 0 && n <= 100 && Math.abs(n * 100 - Math.round(n * 100)) < 1e-7) && Math.abs(rates[0] + rates[1] + rates[2] - 100) < 1e-7,
        "召唤概率无效"
      );
      s.history.forEach((item, i) => {
        shape(item, "id rank fresh no pity");
        requireData(
          s.owned.includes(item.id) && item.rank === rank[item.id] && bool(item.fresh) && item.no === s.draws - i && item.no >= 1 && (!own(item, "pity") || item.pity === "UR" && item.rank === "UR" || item.pity === "SSR+" && item.rank !== "SR"),
          fail
        );
        if (i <= s.srStreak) requireData(i < s.srStreak ? item.rank === "SR" : item.rank !== "SR", fail);
        if (i <= s.noUR) requireData(i < s.noUR ? item.rank !== "UR" : item.rank === "UR", fail);
      });
    }
    const look = (id, key2) => key2 === "field" || key2 === "night" || id === 1 && key2 === "gala";
    const pageOwner = (n) => int(n, 3, 25) && n !== 4 ? 1 : n === 30 || int(n, 32, 35) ? 2 : n === 36 || int(n, 38, 41) ? 3 : 0;
    const venueOf = (page) => venues.find(([lo, hi]) => int(page, lo, hi))?.[0] || 0;
    const storyError = "主线存档的角色、分支或剧情位置无效";
    function note(n, id) {
      shape(n, "look route");
      requireData(look(id, n.look) && int(n.route, 0, 1), storyError);
    }
    function flags(f, id, last) {
      const allowed = {
        item: ["灯", "曲"],
        shell: ["蓝", "白"],
        protect: ["护琴", "护她"],
        first: ["左", "右"],
        rope: ["连", "断"],
        e: [morning[last]]
      };
      shape(f, ["", "item", "shell protect e", "first rope e"][id]);
      for (const [key2, v] of Object.entries(f)) requireData(allowed[key2].includes(v), storyError);
    }
    function picks(o, id) {
      map(o, 40, (v, k) => requireData([14, 15, 23, 34, 40].includes(k) && pageOwner(k) === id && int(v, 0, 1), storyError));
    }
    function snapshot(v, id, page, battles) {
      requireData(
        record(v) && int(id, 1, 3) && v.id === id && int(v.support, 0, 8) && (v.last === 0 || endings[id].includes(v.last)),
        storyError
      );
      requireData(pageOwner(page) === id && (page === openings[id] || battles[id]), storyError);
      requireData(v.venue === venueOf(page) && v.support !== id, storyError);
      if (endings[id].includes(page)) requireData(v.last === page, storyError);
      else if ([23, 24, 25].includes(page)) requireData(v.last === 22, storyError);
      else if ([35, 41].includes(page)) requireData(v.last, storyError);
      else requireData(v.last === 0, storyError);
      flags(v.flags, id, v.last);
      if (page === 5 || page === 6) requireData(v.flags.item === (page === 5 ? "灯" : "曲"), storyError);
      if (v.echo != null) note(v.echo, id);
      if (v.heard != null) note(v.heard, id);
    }
    function story(st) {
      const usual = "id venue support last flags echo heard";
      map(st.visits, 41, (v, page) => {
        shape(v, usual);
        snapshot(v, pageOwner(page), page, st.battles);
      });
      map(st.endings, 40, (v, k) => {
        shape(v, usual + " page picked");
        const id = pageOwner(k);
        snapshot(v, id, v.page, st.battles);
        const finished = v.page === k || [24, 25, 35, 41].includes(v.page);
        requireData(v.last === k && finished && v.venue === venueOf(k) && st.dawns[id], storyError);
        picks(v.picked, id);
      });
      map(st.moves, 3, (k, id) => requireData(endings[id].includes(k) && st.endings[k], storyError));
      map(st.runs, 3, (v, id) => {
        shape(v, usual + " page pos phase picked history lastActions fresh firstMorning newEnd replay");
        snapshot(v, id, v.page, st.battles);
        requireData(int(v.pos, 0, 512) && ["read", "prep", "battle", "reward", "assist", "end"].includes(v.phase), storyError);
        for (const k of ["fresh", "firstMorning", "newEnd", "replay"]) if (own(v, k)) requireData(bool(v[k]), storyError);
        picks(v.picked, id);
        if (own(v, "lastActions")) picks(v.lastActions, id);
        requireData(
          list(v.history, 125) && v.history.every(
            (row) => list(row, 2) && row.length === 2 && row.every((t) => typeof t === "string" && !/["'=\\]/.test(t))
          ),
          storyError
        );
        if (["battle", "reward"].includes(v.phase))
          requireData(v.support && v.support !== id && st.pool.owned.includes(v.support), storyError);
        if (["prep", "battle", "reward"].includes(v.phase)) requireData(v.page === openings[id], storyError);
        if (["assist", "end"].includes(v.phase))
          requireData(v.last && v.venue && [11, 12, 16, 17, 21, 24, 25, 35, 41].includes(v.page), storyError);
        if (v.phase === "end") requireData(st.endings[v.last], storyError);
        if (v.phase === "reward") requireData(st.battles[id] && loot[id].every((key2) => own(v.flags, key2)), storyError);
      });
      requireData(record(st.branches), storyError);
      for (const [k, v] of Object.entries(st.branches)) {
        requireData(bool(v), storyError);
        if (/^p(?:14|15|23|34|40)-[01]$/.test(k)) continue;
        const [from, to] = k.split("-").map(Number);
        requireData(k === from + "-" + to && pageOwner(from) && pageOwner(from) === pageOwner(to), storyError);
      }
      map(st.outfits, 3, (key2, id) => requireData(look(id, key2), "装扮记录无效"));
      requireData(record(st.letters));
      for (const [k, v] of Object.entries(st.letters)) {
        const [id, key2] = k.split("-");
        requireData(/^[123]-(field|night|gala)-[01]$/.test(k) && look(+id, key2) && bool(v), "私笺记录无效");
      }
      map(st.lastNote, 3, (n, id) => {
        if (n !== null) note(n, id);
      });
    }
    function night(st) {
      const error = "夜游邀约的角色或剧情位置无效";
      function scene(r, id) {
        shape(r, "v look note move flag chapter line a b play touch done");
        requireData(
          r.v === 1 && look(id, r.look) && (r.note === "" || typeof r.note === "string" && /[01]$/.test(r.note) && look(id, r.note.slice(0, -1))) && (r.move === 0 || endings[id].includes(r.move)) && ["", "灯", "曲", "蓝", "白", "连", "断"].includes(r.flag) && int(r.chapter, 0, 3) && int(r.line, 0, 512) && int(r.a, 0, 1) && int(r.b, 0, 2) && bool(r.done),
          error
        );
        requireData(
          r.touch == null || list(r.touch, 2) && r.touch.length === 2 && int(r.touch[0], 0, 1) && int(r.touch[1], 0, 512),
          error
        );
        const p = r.play;
        shape(p, "step wrong help turns error");
        requireData(
          int(p.step, 0, [0, 7, 4, 0][id]) && int(p.wrong) && bool(p.help) && (!own(p, "turns") || int(p.turns)) && (!own(p, "error") || bool(p.error)),
          error
        );
      }
      map(st.afterhours, 3, (slot3, id) => {
        shape(slot3, "run album latest");
        if (slot3.run != null) scene(slot3.run, id);
        map(
          slot3.album,
          2,
          (entry, n) => {
            scene(entry, id);
            requireData(entry.b === n && entry.chapter === 3 && !entry.done, error);
          },
          0
        );
        if (own(slot3, "latest")) requireData(int(slot3.latest, 0, 2) && slot3.album[slot3.latest], error);
        if (slot3.run?.done) requireData(slot3.run.chapter === 3 && slot3.album[slot3.run.b], error);
      });
    }
    function expedition(st) {
      const { campaign: p, pool: { owned, copies }, endings: endings2, trained, xp } = st;
      const error = "远征战局或队伍记录无效，现有进度未改动";
      const check = (condition) => requireData(condition, error);
      function loadout(s, active) {
        check(list(s.team, 2) && s.team.length === 2 && unique(s.team) && s.team.every((id) => owned.includes(id)));
        check(typeof s.deck === "string" && own(deckUnlocks, s.deck) && deckUnlocks[s.deck] <= p.cleared);
        if (own(s, "relic")) check(Object.values(endings2).some((entry) => entry.venue === s.relic));
        if (own(s, "duet")) check(!own(s, "relic") && !own(s, "reserve") && validDuet(st, s.duet, s.team));
        if (own(s, "reserve")) {
          const id = s.reserve;
          check(
            int(id, 4, 8) && !own(s, "relic") && p.cleared >= 5 && owned.includes(id) && !s.team.includes(id) && (trained[id] || (xp[id] || 0) + 30 * (copies[id] || 0) >= 100)
          );
        }
        if (own(s, "tactics"))
          map(s.tactics, 3, (key2, id) => check((active ? s.team : owned).includes(id) && skillKey(key2) && (key2 === "echo" || key2 === "vow" || readHome(st, id, key2))));
      }
      shape(p, "cleared team deck mix battle sequence tactics earned relic reserve duet trophies trim seals notes");
      check(int(p.cleared, 0, 30) && (!own(p, "sequence") || int(p.sequence)));
      loadout(p, false);
      check(keepsake.valid(p));
      if (own(p, "trophies")) check(list(p.trophies, 6) && unique(p.trophies) && p.trophies.every((n) => isMaster(n) && n <= p.cleared));
      if (own(p, "trim")) check(isMaster(p.trim) && p.trophies?.includes(p.trim));
      if (own(p, "earned"))
        check(list(p.earned, 12) && unique(p.earned) && p.earned.every((x) => typeof x === "string" && /^s[123][evab]$/.test(x) && (/[ev]$/.test(x) || readHome(st, +x[1], x[2] === "a" ? "arc" : "bay"))));
      const b = p.battle;
      if (b == null) {
        if (own(p, "mix")) check(validMix(p.deck, p.mix, p.cleared));
        return;
      }
      shape(
        b,
        "version stageId team deck mix seed sequence startCleared round winner bonus log trace player enemy turn phase roundWinner reason swapped enemySwapped intent tactics relic reserve duet" + (b?.version === 3 ? " master overkill" : "")
      );
      loadout(b, true);
      check(b.duet === p.duet);
      check(sameMix(p, b));
      check(
        (b.version === 1 || b.version === 2 && b.stageId >= energy.unlock || b.version === 3 && b.master === true && isMaster(b.stageId) && p.cleared >= b.stageId) && int(b.stageId, 1, Math.min(p.cleared + 1, 30)) && int(b.seed, 0, 4294967295) && (!own(b, "sequence") || int(b.sequence)) && (b.sequence ?? 0) === (p.sequence ?? 0) && (!own(b, "startCleared") || b.startCleared === p.cleared) && int(b.round, 1, 3) && int(b.turn, 1, 4) && int(b.bonus, 0, 2) && bool(b.swapped) && bool(b.enemySwapped) && list(b.log, 28) && b.log.every((v) => typeof v === "string" && v.length <= 128 && !/["'=\\]/.test(v))
      );
      const fourth = b.duet ? "pair" + b.duet : b.relic ? "r" + b.relic : b.reserve ? reserveCards[b.reserve] : b.deck + 3;
      const playerCards = b.team.flatMap(
        (id) => [1, 2, 3, 4, 5].map(
          (n) => n === 4 && b.tactics?.[id] ? "s" + id + b.tactics[id][0] : "h" + id + n
        )
      ).concat(b.mix ?? [b.deck + 0, b.deck + 1, b.deck + 2], fourth);
      for (const side of [b.player, b.enemy]) {
        shape(side, "wins hp maxHp charge shield last hand pile used" + (b.version >= 2 ? " energy" : ""));
        check(
          int(side.wins, 0, 2) && int(side.hp, 0, 26) && side.maxHp === 26 && int(side.charge, 0, 10) && int(side.shield, 0, 60) && ["", "水", "火", "风", "光", "月"].includes(side.last) && list(side.hand, 6) && list(side.pile, 8) && list(side.used, 12)
        );
        if (b.version >= 2) check(validEnergy(side.energy, side.used.length));
        const cards2 = side.hand.concat(side.pile, side.used);
        check(cards2.length === 14 && cards2.every((x) => typeof x === "string"));
        if (side === b.player) check(unique(cards2) && cards2.every((c) => playerCards.includes(c)));
        else {
          const expected = enemyRecipe(b.stageId, b.version === 3).sort();
          check(cards2.sort().every((id, i) => id === expected[i]));
        }
      }
      const a = b.player, e = b.enemy, wins = a.wins + e.wins;
      check(a.hand.length === e.hand.length && a.used.length === e.used.length);
      if (b.version === 3 && !a.hp && !e.hp) {
        shape(b.overkill, "player enemy");
        const x = b.overkill;
        check(int(x.player, 0, 60) && int(x.enemy, 0, 60));
      } else check(!own(b, "overkill") && b.reason !== "溢伤领先");
      check(roundConsistent(b) && validTrace(b, playerCards, cards));
      if (b.phase === "play") {
        check(
          b.reason === "" && b.roundWinner === null && b.winner === null && wins === b.round - 1 && Math.max(a.wins, e.wins) < 2 && a.hp && e.hp && a.hand.length > 4 - b.turn && e.hand.includes(b.intent)
        );
      } else {
        check(
          ["round", "done"].includes(b.phase) && ["player", "enemy"].includes(b.roundWinner) && b[b.roundWinner].wins && wins === b.round && b.intent === null && ["同分我方胜", "溢伤领先", "护盾领先", "生命归零", "生命领先", "敌方让局", "我方让局"].includes(b.reason)
        );
        if (b.phase === "done") check(b.winner === b.roundWinner && b[b.winner].wins === 2);
        else check(b.winner === null && Math.max(a.wins, e.wins) < 2);
      }
    }
    function validateRaid(c) {
      const ids = { crusadeRoster: 20, owned: 20, squad: 20, cleared: 12, wearStrip: 20, tamedBosses: 12, completedTrysts: 20 };
      const counters = ["draws", "srStreak", "noUR", "commanderXp", "gifts", "abyssClears"];
      const flags2 = ["reviewUnlocked", "hardMode", "liteFx"];
      const code = (v) => typeof v === "string" && /^[a-zA-Z0-9_-]{1,64}$/.test(v);
      const fail = "讨伐存档不完整或包含无效数据，未替换进度";
      shape(c, "v starterId xp bonds copies stars outfits videos relics equippedRelics wardrobe3d abyssAffix seenTips " + [...Object.keys(ids), ...counters, ...flags2].join(" "));
      requireData(c.v === 1 && int(c.starterId, 0, 20) && flags2.every((k) => bool(c[k])) && counters.every((k) => int(c[k])) && code(c.abyssAffix), fail);
      requireData(c.srStreak < 10 && c.noUR < 20, fail);
      for (const [k, hi] of Object.entries(ids)) {
        requireData(list(c[k], k === "squad" ? 3 : hi) && unique(c[k]) && c[k].every((id) => int(id, 1, hi)), fail);
      }
      for (const k of ["xp", "bonds", "copies"]) map(c[k], 20, (v) => requireData(int(v), fail));
      map(c.stars, 12, (v) => requireData(int(v, 1, 3), fail));
      map(c.wardrobe3d, 4, (v) => requireData(code(v), fail));
      for (const k of ["outfits", "videos", "seenTips", "relics"]) {
        requireData(list(c[k], 128) && unique(c[k]) && c[k].every((v) => typeof v === "string" && (k === "outfits" ? /^boudoir([1-4]|9|1[0-6])\.webp$/.test(v) : k === "videos" ? /^v[1-6]$/.test(v) : code(v))), fail);
      }
      map(c.equippedRelics, 20, (v) => requireData(c.relics.includes(v), fail));
      requireData(unique(Object.values(c.equippedRelics)), fail);
    }
    function validate(st, warnings) {
      shape(st, "v crusade pool featured music quiet sound campaign patrol duels harbor afterhours chords encores homeward formations " + Object.keys(collections).join(" ") + " " + baseMaps);
      requireData(st.v === 2, "不支持此存档版本，请使用导出时的游戏版本");
      if (own(st, "crusade")) validateRaid(st.crusade);
      pool(st.pool);
      for (const k of baseMaps.split(" ")) if (!own(st, k)) st[k] = {};
      if (!own(st, "music")) st.music = true;
      if (!own(st, "quiet")) st.quiet = false;
      requireData(bool(st.music) && bool(st.quiet) && (!own(st, "featured") || int(st.featured, 1, 3)), "大厅角色或游戏设置无效");
      if (own(st, "sound")) {
        shape(st.sound, "music effects");
        requireData(
          [st.sound.music, st.sound.effects].every((n) => Number.isFinite(n) && n >= 0 && n <= 1),
          "音量设置无效"
        );
      }
      for (const k of ["battles", "dawns", "viewed"]) map(st[k], k === "viewed" ? 64 : 3, (v) => requireData(bool(v)));
      map(st.trained, 8, (v) => requireData(bool(v) || int(v, 0, 1)));
      for (const k of ["bonds", "xp"]) map(st[k], 8, (n) => requireData(int(n), "伙伴等级或好感记录无效"));
      for (const [k, [max, label]] of Object.entries(collections))
        if (own(st, k)) {
          requireData(list(st[k], 1024) && st[k].every((n) => int(n, 1, max)), label + "编号无效");
          if (!unique(st[k])) {
            st[k] = [...new Set(st[k])];
            warnings.push("已合并重复的" + label + "记录。");
          }
        }
      story(st);
      if (own(st, "afterhours")) night(st);
      if (own(st, "chords")) requireData(validSongs(st), "合奏曲目与已结识伙伴或邀约进度不符");
      if (own(st, "encores")) requireData(validEncores(st), "合奏挑战记录与已收录的尾声不符");
      if (own(st, "homeward")) requireData(validHome(st, cards), "归航邀约的出牌、赴约记录与进度不符");
      if (own(st, "campaign")) expedition(st);
      if (own(st, "formations")) requireData(st.campaign && host.Campaign?.formation?.valid(st), "阵容册与已拥有的角色或解锁条件不符");
      if (own(st, "patrol")) {
        requireData(st.campaign && host.Campaign?.watchbook.valid(st), "巡夜路线、灯藏或战斗记录与进度不符");
      }
      if (own(st, "harbor")) {
        requireData(st.campaign && host.Campaign?.harbor.valid(st), "双灯守港的航线、阵容或战报与进度不符");
      }
      if (own(st, "duels")) {
        requireData(st.campaign && host.Campaign?.league.valid(st), "牌会战绩、争牌选择或对局记录与进度不符");
      }
      if (st.logbook) {
        const receipts = new Set(st.logbook);
        requireData(st.logbook.filter((id) => id >= 31 && id <= 33).length <= 1, "手账只能佩戴一枚胸针");
        for (let i = 0; i < 6; i++) {
          const a = receipts.has(41 + i * 2), b = receipts.has(42 + i * 2);
          if (a || b) requireData(a !== b && st.campaign?.cleared >= (i + 1) * 5, "战地回信与远征进度不符");
        }
      }
    }
    function checkValue(st) {
      const data = JSON.stringify(st);
      let a = 1, b = 0;
      for (let i = 0; i < data.length; i++) {
        a = (a + data.charCodeAt(i)) % 65521;
        b = (b + a) % 65521;
      }
      return (b * 65536 + a).toString(16).padStart(8, "0");
    }
    function read(text) {
      const raw = size(text).trim();
      let parsed;
      try {
        parsed = JSON.parse(raw);
      } catch {
        throw new Error("存档不是完整的 JSON 文件，请重新导出");
      }
      const counter = { fields: 0 };
      const doc = clean(parsed, counter), warnings = [];
      requireData(counter.fields === fieldCount(raw), "存档包含重复字段，请重新导出");
      requireData(record(doc));
      let st = doc;
      if (own(doc, "format") || own(doc, "version")) {
        shape(doc, "format version state check");
        requireData(doc.format === format && doc.version === 1 && record(doc.state), "无法识别此存档格式或版本");
        st = doc.state;
        requireData(doc.check === checkValue(st), "存档校验未通过，文件可能损坏或已被修改");
      } else {
        warnings.push("这是没有文件校验值的旧存档，请核对进度后再导入。");
      }
      validate(st, warnings);
      const featured = st.featured ?? 1;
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
        night: Object.values(st.afterhours || {}).reduce((n, s) => n + count(s.album), 0)
      };
      if (st.crusade) {
        const c = st.crusade;
        summary.raid = {
          cleared: c.cleared.length,
          draws: c.draws,
          art: c.outfits.length,
          videos: c.videos.length,
          owned: !c.starterId && !c.reviewUnlocked && !c.cleared.length && !c.draws && !c.crusadeRoster.length ? 0 : c.starterId && !c.reviewUnlocked ? (/* @__PURE__ */ new Set([c.starterId, ...c.crusadeRoster])).size : (/* @__PURE__ */ new Set([...st.pool.owned, ...c.owned, ...c.crusadeRoster])).size
        };
      }
      return { state: st, summary, warnings };
    }
    function pack(st) {
      requireData(record(st) && st.v === 2, "请选择要导出的游戏进度");
      let text;
      try {
        text = JSON.stringify(st, (_, value) => {
          if (typeof value === "number") requireData(Number.isFinite(value));
          if (record(value)) {
            const proto = Object.getPrototypeOf(value);
            requireData(!proto || !Object.getPrototypeOf(proto));
          }
          return value;
        });
      } catch {
        throw new Error("暂时无法导出这份存档");
      }
      const { state } = read(text);
      return size(JSON.stringify({ format, version: 1, state, check: checkValue(state) }));
    }
    window.Archive = { maxBytes, pack, read };
  })();
})();
