"use strict";
(() => {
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
  function energyValue(ours, theirs, player) {
    return ours === void 0 || theirs === void 0 ? 0 : (ours - theirs) * (player ? 1.4 : 0.85);
  }
  function validEnergy(value, plays) {
    return Number.isInteger(value) && value >= (plays <= 2 ? plays : 1) && value <= (plays < 2 ? plays : ENERGY_MAX);
  }
  var energy = Object.freeze({ max: ENERGY_MAX, unlock, after, effect });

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
  function duetEffect(id, prev) {
    return prev ? available.get(id)?.branches[prev] : void 0;
  }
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
  function validDuet(st, id, team) {
    return !!id && teamDuet(team) === id && (!st || duetOpen(st, id) && heard(st, id).length > 0);
  }
  function equipDuet(st, id) {
    const p = st?.campaign;
    if (!p || p.battle) return false;
    if (id === 0) {
      delete p.duet;
      return true;
    }
    if (!validDuet(st, id, p.team)) return false;
    p.duet = id;
    delete p.reserve;
    delete p.relic;
    return true;
  }
  function arrangeDuet(st, id) {
    const p = st?.campaign;
    if (!p || p.battle || !duetOpen(st, id) || !heard(st, id).length) return false;
    if (teamDuet(p.team) !== id) p.team = duetCrew(id);
    return equipDuet(st, id);
  }
  function rememberDuet(st, id, lead2) {
    if (!duetOpen(st, id) || !duetCrew(id).includes(lead2)) return null;
    const prior = heard(st, id);
    const result = globalThis.StarportRules?.("story.duet", { lead: lead2, heard: prior });
    if (result ? !result.fresh : prior.includes(lead2)) return { first: false, fresh: false };
    const gain = result?.bond ?? (prior.length ? 0 : 3);
    (st.chords ??= []).push(id * 10 + lead2);
    if (gain) {
      const bonds = st.bonds ??= {};
      for (const n of duetCrew(id)) bonds[n] = (bonds[n] || 0) + gain;
    }
    return { first: gain > 0, fresh: true };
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
  function createEncore(sim) {
    const { view, act, challenge, preview } = sim;
    function opening(d) {
      const pair = key(d.code), team = duetCrew(pair);
      const st = {
        campaign: { ...sim.initial(), cleared: 30, team, deck: d.deck, duet: pair },
        pool: { owned: [1, 2, 3] },
        chords: [pair * 10 + team[0]]
      };
      const b = challenge(st, d.stage, () => 3, d.seed);
      if (!b) return null;
      for (const id of d.prefix) {
        const index = view(b).hand.findIndex((c) => c.id === id);
        if (index < 0 || !act(b, { type: "play", index, boost: false }).length) return null;
      }
      return b;
    }
    function read(b, ids) {
      const { turn, stage, intent, phase, player, enemy, hand } = view(b);
      if (phase !== "play" || !intent) return null;
      const choices = [];
      for (const id of ids) {
        const index = hand.findIndex((c) => c.id === id);
        if (index < 0) return null;
        const move = hand[index];
        for (const boost of [false, true]) {
          const result = preview(b, index, boost);
          if (result) choices.push({ move, boost, result });
        }
      }
      return { turn, stage, player, enemy, intent, choices };
    }
    function replay(st, code, line = []) {
      const d = get(code);
      if (!d || !available2(st, code) || !Array.isArray(line) || line.length > 2) return null;
      const b = opening(d);
      if (!b) return null;
      const ids = [d.skill, "pair" + key(code)];
      if (d.seed % 2) ids.reverse();
      const log = [];
      for (const request of line) {
        const seat2 = read(b, ids);
        if (!seat2 || !request) return null;
        const { choices, ...visible } = seat2;
        const chosen = choices.find((a) => a.move.id === request.id && a.boost === request.boost);
        if (!chosen) return null;
        const index = view(b).hand.findIndex((c) => c.id === request.id);
        if (!act(b, { type: "play", index, boost: request.boost }).length) return null;
        ids.splice(ids.indexOf(request.id), 1);
        log.push({ ...visible, ...chosen });
      }
      const v = view(b), complete = v.phase === "round";
      const seat = complete ? null : read(b, ids);
      if (!complete && !seat) return null;
      return {
        code,
        topic: d.topic,
        hint: d.hint,
        note: d.note,
        log,
        seat,
        reason: v.reason,
        stage: v.stage,
        win: complete && v.roundWinner === "player",
        complete,
        claimed: !!st.encores?.includes(code)
      };
    }
    function settle(st, code, line) {
      const result = replay(st, code, line);
      if (!result?.complete) return null;
      const first = result.win && !result.claimed;
      if (first) {
        ;
        (st.encores ??= []).push(code);
        st.pool.tickets++;
      }
      return { ...result, first };
    }
    function list(st, id) {
      return scenes.filter((s) => key(s.code) === id && available2(st, s.code)).map(({ code, topic }) => ({ code, topic, claimed: !!st.encores?.includes(code) }));
    }
    return Object.freeze({ list, replay, settle });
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
    const count3 = seals.length;
    const open = unlock2(book, c);
    const boss = book.cleared >= c * 5;
    const replies = open ? (book.notes || []).filter((n) => Math.floor(n / 10) === c).map((n) => n % 10) : [];
    const todo = [!boss ? "通关 " + c + "-5" : "", count3 < minimum ? "再获 " + (minimum - count3) + " 枚本章星印" : ""].filter(Boolean);
    return {
      ...site,
      chapter: c,
      garden: c + 3,
      ids,
      seals,
      count: count3,
      boss,
      open,
      replies,
      last: replies.at(-1) || 0,
      complete: count3 === 5,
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

  // engine/marks.ts
  var count = (ok) => (rows) => rows.filter(ok).length;
  var total = (fn) => (rows) => rows.reduce((v, s) => v + fn(s), 0);
  var peak = (fn) => (rows) => rows.reduce((v, s) => Math.max(v, fn(s)), 0);
  var dropped = (r) => r.player.hp > 0 && r.enemy.hp === 0;
  var metrics = {
    counter: count((s) => s.counter),
    guard: peak((s) => s.out.player.blocked),
    heal: total((s) => s.out.player.heal),
    boost: count((s) => s.out.player.spent),
    rush: count((s) => s.f.turn <= 3 && dropped(s.out)),
    charged: count((s) => s.f.player.charge > 0),
    prepared: count((s) => s.f.player.charge > 0 && s.out.player.spent),
    pierce: count(({ out: { player: p, enemy: e } }) => p.pierce && p.attack > 0 && e.shield > 0),
    spectrum(rows) {
      let best = 0;
      for (let i = 0; i < rows.length; i++) {
        const seen = /* @__PURE__ */ new Set();
        for (const row of rows.slice(i)) {
          if (row.f.round !== rows[i].f.round || seen.has(row.x)) break;
          seen.add(row.x);
        }
        best = Math.max(best, seen.size);
      }
      return best;
    },
    release: (rows) => rows.filter(({ out }, i) => {
      const prev = rows[i - 1];
      return prev && prev.f.player.energy === ENERGY_MAX && !prev.out.player.spent && out.player.spent;
    }).length,
    combo: count((s) => s.counter && s.link),
    finish: count((s) => s.counter && dropped(s.out)),
    clean: count((s) => s.out.player.blocked > 0 && s.out.enemy.damage === 0),
    charge: total((s) => s.f.player.charge),
    hit: peak((s) => s.f.enemy.hp + s.out.enemy.heal - s.out.enemy.hp),
    loaded: count((s) => s.f.player.energy === ENERGY_MAX && s.counter && s.out.enemy.spent),
    links: count((s) => s.link),
    suppress: count((s) => s.out.enemy.spent && s.counter),
    colors: (rows) => new Set(rows.map((s) => s.x)).size,
    blocked: total((s) => s.out.player.blocked),
    clutch: count((s) => s.f.player.hp <= 8 && s.out.winner === "player" && s.out.player.hp > 0),
    healthy: peak((s) => s.out.winner === "player" ? s.out.player.hp : 0)
  };
  var goals = [
    ["counter", 3, "克制敌牌 3 次", "看敌方亮出的元素，找有「克制」标记的手牌。水克火和光，遇到这两种都能选璃歌。"],
    ["guard", 5, "单拍挡下 5 点伤害", "用踏月回身或珍珠水幕接重击。只算护盾实际挡下的伤害，遇到穿盾先保留。"],
    ["heal", 7, "累计回复 7 点生命", "带上璃歌。先掉血再接水牌，换元素能多回 3 点。溢出的治疗和局间回满都不计。"],
    ["boost", 2, "强化出牌 2 次", "星能攒到 3 点后，选牌再点「强化」。相邻两张换元素，能更快回满。"],
    ["rush", 1, "前三拍击倒并存活", "任一局在第 3 拍结束前让蛾后生命归零，自己还要活着。试试先蓄势，再让紫弦接月。"],
    ["charged", 2, "带着蓄势出牌 2 次", "用有蓄势的牌起手，下一拍接攻击。接风连携也能蓄势，局末没能用掉的不计。"],
    ["pierce", 2, "有效穿盾 2 次", "在敌方有盾或正加盾时打出穿盾攻击。可以带紫弦，先出异色再接月。"],
    ["spectrum", 3, "同局连出 3 种元素", "同一局连出三张元素各不相同的牌。例如水、月、火。用战术牌补足第三种元素。"],
    ["release", 1, "留满星能，下张再强化", "拍初星能已满，先普通出一张，下一张再点强化。允许跨局，换牌不会打断。"],
    ["combo", 2, "同拍克制并连携 2 次", "先换元素触发连携，再看这一张是否同时克制敌牌。可带紫弦和绯雪交替出月、风。"],
    ["finish", 1, "用克制牌击倒并存活", "任一局在击倒敌人的这一拍克制对方，同时我方生命大于零。盯住敌方残血时的意图。"],
    ["clean", 1, "靠格挡无伤接招 1 次", "挡下整次攻击，并且没吃到反伤。看到敌方蓄势的小招就架盾，别等重击落下。"],
    ["charge", 5, "累计消耗 5 点蓄势", "先打蓄势牌，下一拍自动消耗。留在局末的蓄势不算。紫弦的听风引弦一次就能攒 3 点。"],
    ["hit", 16, "单拍打掉 16 点生命", "敌方血量足够时发力。用蓄势、连携和强化叠加，击倒时超出对方生命的伤害不计。"],
    ["loaded", 1, "满星能时克制敌方强化", "在双方都已有 3 点星能的一拍克制敌牌。自己不必花星能。先攒满，等对方亮出强化意图。"],
    ["links", 4, "触发 4 次连携", "同一局的相邻两张牌换元素。可把一张异色战术牌留在两张月牌之间。"],
    ["pierce", 3, "有效穿盾 3 次", "穿盾要打到实际有盾的敌人。把紫弦的月牌隔开使用，绯雪的穿盾招式也能补足次数。"],
    ["suppress", 2, "克制敌方强化 2 次", "看敌方星能，不必等自己满能。把克制牌留给带 ✦ 标记的敌方意图。"],
    ["prepared", 1, "带着蓄势强化出牌", "先用听风引弦或风连携蓄势。下一拍同时有蓄势和 3 点星能，点「强化」再出牌。"],
    ["colors", 4, "全场打出 4 种元素", "不同局可以累积。试试紫弦、璃歌搭配整套逐猎，水、月、风、光、火五色齐全。"],
    ["clean", 2, "靠格挡无伤接招 2 次", "看到低攻击就用盾吃下这一拍。反伤也算受伤，用穿盾避免敌方反击。"],
    ["blocked", 26, "累计格挡 26 点", "多带盾牌，换元素接光能额外加 3 盾。没被打掉的余盾和穿盾伤害都不计。"],
    ["hit", 16, "单拍打掉 16 点生命", "先蓄势，再用带穿盾的月连携破局。打在护盾上和超过敌方剩余生命的部分不计。"],
    ["clutch", 1, "低血反击赢下一局", "出牌前我方生命不超过 8。本拍打完仍存活并直接赢局。治疗、反伤、末拍守住领先都可以。"],
    ["guard", 8, "单拍挡下 8 点伤害", "留盾给对方的重击，碰到穿盾就换一拍。光连携和光强化都能叠在基础盾上。"],
    ["links", 5, "触发 5 次连携", "善用换牌，同一局交替出不同元素。尽量避免只剩同色手牌，隔局第一张不算连携。"],
    ["charge", 7, "累计消耗 7 点蓄势", "绯雪的风连携可以再加蓄势。把蓄势招式放前面，确保能接上下一张。"],
    ["healthy", 8, "赢下一局时还剩 8 点生命", "靠出牌赢局才算。让璃歌接水连携，或用穿盾绕开龙鳞的反伤。"],
    ["boost", 3, "强化出牌 3 次", "强化后换色能立刻回 2 星能。下一局会保留星能，别把第一次强化留到决胜局。"],
    ["combo", 3, "同拍克制并连携 3 次", "留两三种元素应对古龙变招。先看此牌是否克制，再看它和我方上一张是否异色。"]
  ];
  function goal(stage) {
    const g = Number.isInteger(stage) ? goals[stage - 1] : null;
    return g ? { stage, key: g[0], aim: g[1], title: g[2], tip: g[3] } : null;
  }
  function createMarks(strong, rehearse) {
    function read(stage, frames) {
      const g = goal(stage);
      if (!g) return null;
      const rows = [];
      const measure = metrics[g.key];
      let value = 0, at = -1;
      for (const [i, f] of frames.entries()) {
        if (f.stageId !== stage || f.master || f.light || f.tier) return null;
        const out = rehearse(f, f.index, f.boost);
        if (!out) return null;
        const x = f.hand[f.index].element;
        rows.push({ f, out, x, counter: strong[x].includes(f.intent.element), link: !!f.player.last && f.player.last !== x });
        if (value < g.aim) {
          value = measure(rows);
          if (value >= g.aim) at = i;
        }
      }
      value = measure(rows);
      return { ...g, value, done: value >= g.aim, at };
    }
    return Object.freeze({ goal, read });
  }

  // engine/weave.ts
  var deckUnlocks = Object.freeze({ dawn: 0, cinder: 1, tide: 5, wing: 10, glass: 15, oath: 20, nova: 25 });
  var mixUnlock = 10;
  function unlocked(id, cleared) {
    return typeof id === "string" && Object.hasOwn(deckUnlocks, id) && deckUnlocks[id] <= cleared;
  }
  function slot(index) {
    return index === 0 || index === 1 || index === 2;
  }
  function makeMix(deck2, keep, sub, omit, cleared) {
    if (typeof cleared !== "number" || !Number.isSafeInteger(cleared) || cleared < mixUnlock || !unlocked(deck2, cleared) || !unlocked(sub, cleared) || sub === deck2 || !slot(keep) || !slot(omit))
      return null;
    return [deck2 + keep, sub + (omit === 0 ? 1 : 0), sub + (omit === 2 ? 1 : 2)];
  }
  function mixInfo(deck2, mix2, cleared) {
    if (!Array.isArray(mix2) || mix2.length !== 3) return null;
    const [a, b, c] = mix2;
    if (typeof a !== "string" || typeof b !== "string" || typeof c !== "string") return null;
    const sub = b.slice(0, -1), keep = Number(a.at(-1)), omit = 3 - Number(b.at(-1)) - Number(c.at(-1));
    const check = makeMix(deck2, keep, sub, omit, cleared);
    return check && check[0] === a && check[1] === b && check[2] === c ? { sub, keep, omit } : null;
  }
  function validMix(deck2, mix2, cleared) {
    return mixInfo(deck2, mix2, cleared) !== null;
  }
  function sameMix(p, b) {
    if (p.mix === void 0 && b.mix === void 0) return true;
    const { deck: deck2, cleared, mix: mix2 } = p, copy5 = b.mix;
    return b.startCleared === cleared && deck2 === b.deck && validMix(deck2, mix2, cleared) && validMix(deck2, copy5, cleared) && mix2.every((id, i) => copy5[i] === id);
  }
  function weaveCards(deck2, snapshot, cards2) {
    const base = deck2?.cards || [];
    if (!snapshot || !deck2 || snapshot.deck !== deck2.id || snapshot.mix === void 0) return base;
    const { mix: mix2 } = snapshot;
    if (!validMix(deck2.id, mix2, snapshot.startCleared ?? snapshot.cleared)) return base;
    const a = cards2[mix2[0]], b = cards2[mix2[1]], c = cards2[mix2[2]], last = base[3];
    if (!a || !b || !c || !last) return base;
    return [a, b, c, last];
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
  function hero(id, name, element, weapon, desc, moves2) {
    const list = moves2.map((args, i) => card("h" + id + (i + 1), id, i === 4 ? "绝技" : "技能", element, ...args));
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
  var slot2 = 3;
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
  function deck(id, name, color, desc, moves2) {
    decks.push({ id, name, color, unlock: deckUnlocks[id], desc, cards: moves2.map((args, i) => card(id + i, 0, "战术", ...args)) });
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
  var relicOf = (id) => Number.isInteger(id) && relicBy[id];
  var families = {};
  function family(art, moves2) {
    families[art] = moves2.map((args, i) => card(art + i, 0, "敌技", ...args));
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

  // engine/strategy.js
  function strategy({ cards: cards2, strong, energy: energy2, resolve, potential, rate, TURNS: TURNS2, chooseAction }) {
    function tendencies(plays, opposing) {
      let counters = 0, guards = 0;
      for (let i = 0; i < plays.length; i++) {
        const move = cards2[plays[i]], versus = cards2[opposing[i]];
        if (strong[move.element].includes(versus.element)) counters++;
        if (move.shield >= 3) guards++;
      }
      return { counter: 0.5 + 1.8 * (counters + 1) / (plays.length + 2), guard: (guards + 1) / (plays.length + 2) };
    }
    function response(values, h) {
      values.sort((a, b) => a - b);
      const n = values.length;
      let weight = h / n, score = 0;
      for (let i = 0; i <= n - h; i++) {
        score += weight * values[i];
        if (i < n - h) weight *= (n - i - h) / (n - i - 1);
      }
      return score;
    }
    function masterDecision({ stage, player, enemy, turn, hand, possible: possible2, habits, canSwap, legacy = false }) {
      const pressure = 0.5 + habits.counter * 0.2;
      function rank2(p, e, beat, ours, unseen, track) {
        return ours.map((move, index) => {
          const ongoing = [];
          const scores = unseen.map((reply) => {
            const evaluate2 = (boost) => {
              const result = resolve(p, e, reply, move, beat, stage.id, false, boost, !!stage.master, stage.light);
              const score = rate(result, e, p, move, ours, beat, stage.style, false, !!stage.light, legacy);
              return { reply, result, score };
            };
            const plain = evaluate2(false);
            const paid = p.energy === energy2.max ? evaluate2(true) : plain;
            const answer = paid.score < plain.score ? paid : plain;
            if (track && !answer.result.winner) ongoing.push(answer);
            return answer.score;
          });
          const mean = scores.reduce((a, b) => a + b, 0) / scores.length;
          const likely = response(scores, p.handSize);
          return { index, score: mean + pressure * (likely - mean), best: scores.at(-1), likely, ongoing };
        });
      }
      const rated = rank2(player, enemy, turn, hand, possible2, turn < TURNS2);
      rated.sort((a, b) => b.score - a.score);
      const second = legacy ? 1 : rated.findIndex(({ index }) => hand[index] !== hand[rated[0].index]);
      if (turn < TURNS2 && rated[second] && rated[0].score - rated[second].score < 8) {
        for (const candidate of [rated[0], rated[second]]) {
          const { ongoing, likely, index } = candidate;
          if (!ongoing.length) continue;
          const sample = ongoing.reduce((a, b) => Math.abs(a.score - likely) < Math.abs(b.score - likely) ? a : b);
          const p = { ...player, ...sample.result.player, last: sample.reply.element, handSize: player.handSize - 1 };
          const e = { ...enemy, ...sample.result.enemy, last: hand[index].element, handSize: enemy.handSize - 1 };
          const ours = hand.filter((_, i) => i !== index);
          const left = possible2.filter((c) => c !== sample.reply);
          const best = Math.max(...rank2(p, e, turn + 1, ours, left, false).map((c) => c.score));
          candidate.score += Math.min(4, Math.max(-4, (best - sample.score) * 0.4)) * ongoing.length / possible2.length;
        }
        if (rated[second].score > rated[0].score) [rated[0], rated[second]] = [rated[second], rated[0]];
      }
      const choice = chooseAction?.(true, stage, player, enemy, turn, hand, canSwap, rated);
      if (choice) return choice;
      const top = rated[0], low = rated[rated.length - 1];
      if (canSwap && stage.master && turn === TURNS2 && hand.length === 1 && top.best < -35)
        return { type: "swap", index: 0 };
      if (canSwap && hand.length > 1 && (top.score < -5 || top.score - low.score >= 5 && potential(hand[low.index]) < 10)) {
        return { type: "swap", index: low.index };
      }
      if (!stage.light && !player.wins && turn >= 3 && enemy.hp < player.hp && (rated.every((c) => c.best < -35) || top.score < -32)) return { type: "pass" };
      return { type: "play", index: top.index };
    }
    return { tendencies, masterDecision };
  }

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
  function lamp(id) {
    const [, , stat, amount] = rules[id];
    return { id, stat, amount, tag: lights[id].tag };
  }
  function validLights(value) {
    return Array.isArray(value) && value.length >= 1 && value.length <= 2 && new Set(value).size === value.length && Array.from(value).every((v) => typeof v === "string" && Object.hasOwn(lights, v));
  }
  function lit(id, me, them, move, reply, a, spend) {
    switch (id) {
      case "bow":
        return !!move.charge;
      case "tide":
        return a.heal > 0;
      case "edge":
        return !move.shield && reply.shield > 0;
      case "guard":
        return move.shield >= 3;
      case "ember":
        return me.last === move.element;
      case "echo":
        return them.last === move.element;
      case "moon":
        return a.pierce;
      case "star":
        return spend;
    }
  }
  function illuminate(keys3, me, them, move, reply, a, spend) {
    if (a.tags) a.lit = [];
    for (const id of keys3)
      if (lit(id, me, them, move, reply, a, spend)) {
        const rule = rules[id];
        a[rule[2]] += rule[3];
        a.tags?.push(lights[id].tag);
        a.lit?.push(id);
      }
  }
  function canLight(id, mine, rival) {
    const colors = new Set(mine.map((c) => c.element));
    switch (id) {
      case "bow":
        return mine.some((c) => c.charge);
      case "tide":
        return mine.some((c) => c.heal > 0 || c.element === "水" && colors.size > 1);
      case "edge":
        return mine.some((c) => !c.shield) && rival.some((c) => c.shield);
      case "guard":
        return mine.some((c) => c.shield >= 3);
      case "ember":
        return colors.size < mine.length;
      case "echo":
        return rival.some((c) => colors.has(c.element));
      case "moon":
        return mine.some((c) => c.pierce || c.element === "月" && colors.size > 1);
      case "star":
        return true;
    }
  }

  // engine/trace.ts
  function remember(b, boost) {
    if (!b.trace) {
      if (b.player.used.length) return;
      b.trace = [];
    }
    b.trace.push({ round: b.round, turn: b.turn, boost, hand: b.player.hand.slice() });
  }
  function validTrace(b, roster, catalog) {
    if (!Object.hasOwn(b, "trace")) return true;
    if (!Array.isArray(b.trace) || b.trace.length === 0 || b.trace.length !== b.player.used.length || b.trace.length !== b.enemy.used.length || b.trace.length > 3 * TURNS) return false;
    const available3 = new Set(roster);
    let round = 0, turn = 0, count3 = HAND, swaps = 0;
    let ours = 0, theirs = 0, last = "", rival = "";
    let rest = [];
    for (const [i, row] of b.trace.entries()) {
      if (!row || typeof row !== "object" || Array.isArray(row) || Object.keys(row).length !== 4 || !Number.isInteger(row.round) || row.round < 1 || row.round < round || row.round > b.round || !Number.isInteger(row.turn) || row.turn < 1 || row.turn > TURNS || typeof row.boost !== "boolean" || row.boost && (b.version === 1 || i < 2) || !Array.isArray(row.hand)) return false;
      if (row.round !== round) {
        const delta = row.round - round;
        count3 = Math.min(HAND, count3 + 3 * delta);
        turn = 0;
        swaps = 0;
        last = rival = "";
        rest = [];
        round = row.round;
      }
      const card2 = b.player.used[i];
      if (!card2 || ++turn !== row.turn || row.hand.length !== count3 || new Set(row.hand).size !== count3 || !row.hand.includes(card2) || !row.hand.every((x) => typeof x === "string" && available3.has(x))) return false;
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
      count3--;
    }
    const pass = b.reason === "我方让局" || b.reason === "敌方让局";
    const inRound = b.turn - (b.phase === "play" || pass ? 1 : 0);
    if ((round === b.round ? turn : 0) !== inRound) return false;
    if (round === b.round) {
      for (const [j, held] of rest.entries()) if (b.player.hand[j] !== held) swaps++;
      if (swaps > (b.swapped ? 1 : 0)) return false;
    }
    if (b.version >= 2 && (ours !== b.player.energy || theirs !== b.enemy.energy)) return false;
    return Math.min(HAND, count3 + 3 * (b.round - round)) === b.player.hand.length;
  }
  function start(shield, stars, energy2 = 0) {
    return { hp: HEALTH, maxHp: HEALTH, shield, charge: 0, last: "", ...stars ? { energy: energy2 } : {} };
  }
  function after2(out, last) {
    return {
      hp: out.hp,
      maxHp: HEALTH,
      shield: out.shield,
      charge: out.charge,
      last,
      ...out.energy === void 0 ? {} : { energy: out.energy }
    };
  }
  function playback(cards2, calc, roster) {
    const lookup = (id) => Object.hasOwn(cards2, id) ? cards2[id] : void 0;
    function rehearse(frame, index, boost = false) {
      if (!frame || !Array.isArray(frame.hand) || !Number.isInteger(index) || !frame.hand[index] || frame.light !== void 0 && !validLights(frame.light) || frame.hand.some((c) => !c || !lookup(c.id)) || !lookup(frame.hand[index].id) || !frame.intent || !lookup(frame.intent.id) || typeof boost !== "boolean" || !frame.player || !frame.enemy) return null;
      return calc({
        phase: "play",
        stageId: frame.stageId,
        turn: frame.turn,
        master: !!frame.master,
        ...frame.light ? { light: frame.light.slice() } : {},
        player: { ...frame.player, hand: frame.hand.map((x) => x.id) },
        enemy: { ...frame.enemy },
        intent: frame.intent.id
      }, index, boost);
    }
    function review(b) {
      if (!b?.trace || b.light !== void 0 && !validLights(b.light) || !validTrace(b, roster(b).map((x) => x.id), cards2)) return [];
      const frames = [];
      let round = 0, player = start(b.bonus, b.version >= 2), enemy = start(0, b.version >= 2);
      for (const [i, row] of b.trace.entries()) {
        if (row.round !== round) {
          player = start(b.bonus, b.version >= 2, player.energy);
          enemy = start(0, b.version >= 2, enemy.energy);
          round = row.round;
        }
        const played = b.player.used[i], foe = b.enemy.used[i];
        const intent = foe && lookup(foe);
        if (!intent || !played) return [];
        const frame = {
          ...row,
          stageId: b.stageId,
          ...b.master ? { master: true } : {},
          player,
          enemy,
          ...b.version === 5 && b.tier ? { tier: b.tier } : {},
          ...b.version === 5 && b.selection ? { selection: b.selection } : {},
          ...b.light ? { light: b.light.slice() } : {},
          intent: { ...intent },
          hand: row.hand.map((id) => ({ ...cards2[id] })),
          index: row.hand.indexOf(played)
        };
        const result = rehearse(frame, frame.index, row.boost);
        if (!result || result.winner && b.trace[i + 1]?.round === round) return [];
        frames.push(frame);
        player = after2(result.player, cards2[played].element);
        enemy = after2(result.enemy, intent.element);
      }
      const same2 = (a, b2) => a.hp === b2.hp && a.shield === b2.shield && a.charge === b2.charge && a.last === b2.last && a.energy === b2.energy;
      if (round === b.round && (!same2(player, b.player) || !same2(enemy, b.enemy))) return [];
      return frames;
    }
    return { review, rehearse };
  }

  // engine/closing.ts
  var moves = (f) => f.hand.flatMap(
    (_, index) => f.player.energy === energy.max ? [
      { index, boost: false },
      { index, boost: true }
    ] : [{ index, boost: false }]
  );
  function after3(side, out, last) {
    return {
      maxHp: side.maxHp,
      hp: out.hp,
      shield: out.shield,
      charge: out.charge,
      last,
      ...out.energy === void 0 ? {} : { energy: out.energy }
    };
  }
  function possible(recipe, seen, intent) {
    const left = recipe.slice();
    for (const id of [...seen, intent.id]) {
      const i = left.findIndex((c) => c.id === id);
      if (i < 0) return [];
      left.splice(i, 1);
    }
    return [...new Map(left.map((c) => [c.id, c])).values()];
  }
  function finishFrame(f, a) {
    return {
      ...f,
      turn: TURNS,
      hand: f.hand.filter((_, i) => i !== a.index),
      player: after3(f.player, a.result.player, f.hand[a.index].element),
      enemy: after3(f.enemy, a.result.enemy, f.intent.element),
      // This is a hypothetical hand. No actual fourth play is available yet.
      index: -1,
      boost: false
    };
  }
  function continuous(frames, at) {
    const end = frames[at];
    if (!end || !Number.isInteger(at)) return false;
    for (let i = 0; i <= at; i++) {
      const f = frames[i], prev = frames[i - 1];
      if (!f?.intent || f.stageId !== end.stageId || f.tier !== end.tier || f.master !== end.master || !Number.isInteger(f.round) || prev && f.round < prev.round || f.turn !== (prev && prev.round === f.round ? prev.turn + 1 : 1)) return false;
    }
    return true;
  }
  function replyTable(frames, at, recipe, project, index, boost) {
    const f = frames[at];
    if (!f || f.turn !== TURNS - 1 || !Number.isInteger(index) || !f.hand[index] || f.hand.length < 2 || boost && f.player.energy !== energy.max || !continuous(frames, at)) return null;
    const base = project(f, index, boost);
    if (!base || base.winner) return null;
    const seen = frames.slice(0, at).map((frame) => frame.intent.id);
    const replies = possible(recipe, seen, f.intent);
    if (!replies.length) return null;
    const next = finishFrame(f, { index, boost, result: base });
    return { ...next, intent: replies[0], replies };
  }
  function closing(f, recipe, seen, project) {
    if (f.turn !== TURNS - 1 || f.hand.length < 2) return null;
    const replies = possible(recipe, seen, f.intent);
    if (!replies.length) return null;
    const options = [];
    for (const a of moves(f)) {
      const result = project(f, a.index, a.boost);
      if (!result || result.winner === "player") return null;
      if (!result.winner) options.push({ ...a, result });
    }
    const original = options.find((a) => a.index === f.index && a.boost === f.boost);
    if (!original || options.length < 2) return null;
    function prepare(a) {
      const next = finishFrame(f, a);
      const wins = (intent, m) => project({ ...next, intent }, m.index, m.boost)?.winner === "player";
      return { hand: next.hand, answers: moves(next), wins };
    }
    const base = prepare(original);
    if (replies.every((c) => base.answers.some((m) => base.wins(c, m)))) return null;
    const rank2 = (a) => (a.index === f.index ? 100 : 0) + a.result.player.hp - a.result.enemy.hp + (a.result.player.energy ?? 0);
    for (const a of options.sort((x, y) => rank2(y) - rank2(x))) {
      if (a === original) continue;
      const { hand, answers, wins } = prepare(a);
      const m = answers.find((m2) => replies.every((c) => wins(c, m2)));
      if (!m) continue;
      const move = f.hand[a.index], finish = hand[m.index];
      const start2 = (a.boost ? "强化" : "先出") + "「" + move.name + "」";
      const keep = !a.boost && f.player.energy === energy.max;
      const reason = keep ? "留能" : a.result.player.charge ? "蓄势" + a.result.player.charge : "";
      const title = "「" + finish.name + "」";
      const end = m.boost ? "强化" + title : a.result.player.energy === energy.max ? title + "无需强化" : "出" + title;
      return {
        index: a.index,
        boost: a.boost,
        closing: { id: finish.id, boost: m.boost },
        text: start2 + reason + "，末拍" + end
      };
    }
    return null;
  }
  function lastPair(frames, recipe, project) {
    const last = frames.at(-1), prev = frames.at(-2);
    if (!last || !prev || last.turn !== TURNS || prev.turn !== TURNS - 1 || last.round !== prev.round || !continuous(frames, frames.length - 1))
      return null;
    if (project(last, last.index, last.boost)?.winner !== "enemy" || moves(last).some((m) => project(last, m.index, m.boost)?.winner === "player"))
      return null;
    const plan = closing(
      prev,
      recipe,
      frames.slice(0, -2).map((f) => f.intent.id),
      project
    );
    return plan && {
      ...plan,
      kind: "closing",
      position: frames.length - 2,
      round: prev.round,
      turn: prev.turn,
      text: plan.text + "。按公开牌表，对手末拍换招也能赢下本局。"
    };
  }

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
  var slot3 = (code) => code % 10 === 1 ? "arc" : "bay";
  var variant = (hero2, k) => hero2 * 10 + (k === "arc" ? 1 : 2);
  var integer = (n, top) => Number.isInteger(n) && n > 0 && n <= top;
  var skillKey = (k) => k === "echo" || k === "vow" || k === "arc" || k === "bay";
  function readHome(st, hero2, key2) {
    return !!st.homeward?.some((a) => a.code === variant(hero2, key2) && a.answers?.length);
  }
  function gate(st, code) {
    const progress = st.campaign?.cleared ?? 0;
    if (progress < 3) return "从 1-3 胜场开始";
    if (slot3(code) === "bay" && progress < 7 && !readHome(st, lead(code), "arc")) return "先回应她的追潮邀约，或从 2-2 胜场开始";
    return "";
  }
  function createHomeward(cards2, replay) {
    const earned = (st, code) => st.homeward?.find((a) => a.code === code);
    function list(st, hero2 = 0) {
      return scenes2.filter((s) => !hero2 || lead(s.code) === hero2).map((s) => {
        const { code, title, place, condition, tip } = s;
        const id = lead(code), key2 = slot3(code), record3 = earned(st, code);
        const move = record3 && cards2[record3.move];
        const beat = record3 && move ? { ...record3, answers: record3.answers.slice(), name: move.name } : null;
        const card2 = cards2["s" + id + key2[0]];
        return { code, title, place, condition, tip, gate: gate(st, code), hero: id, key: key2, card: card2, beat, open: !!beat, read: !!beat?.answers.length };
      });
    }
    function collect(st, receipt2, frames) {
      const stage = receipt2.stageId;
      if (!receipt2.win || !integer(stage, st.campaign?.cleared || 0) || !frames.length) return [];
      const events = [];
      for (const f of frames) {
        if (f.stageId !== stage || f.light || f.tier) return [];
        const c = f.hand[f.index];
        if (!c || !integer(c.hero, 3) || !st.pool.owned.includes(c.hero)) continue;
        const out = replay(f, f.index, f.boost);
        if (!out) return [];
        for (const s of scenes2) {
          if (c.hero !== lead(s.code) || gate(st, s.code) || earned(st, s.code) || events.some((a) => a.code === s.code)) continue;
          if (s.match({ c, f, out })) events.push({ code: s.code, stage, round: f.round, turn: f.turn, move: c.id, answers: [] });
        }
      }
      if (events.length) (st.homeward ??= []).push(...events);
      return events.map((e) => e.code);
    }
    function answer(st, code, reply) {
      const a = earned(st, code), id = lead(code);
      if (!a || !byCode(code) || !integer(reply, 2) || !st.pool.owned.includes(id)) return null;
      const fresh2 = !a.answers.includes(reply), first = !a.answers.length;
      if (first) {
        const bond = (st.bonds?.[id] || 0) + 1;
        if (!Number.isSafeInteger(bond + 1)) return null;
        (st.bonds ??= {})[id] = bond;
      }
      if (fresh2) a.answers.push(reply);
      return { first, fresh: fresh2 };
    }
    return Object.freeze({ list, collect, answer });
  }

  // engine/loadout.ts
  var record = (v) => !!v && typeof v === "object" && !Array.isArray(v);
  function freezeGear(p, t) {
    if (p.mix) t.mix = p.mix.slice();
    if (p.reserve) t.reserve = p.reserve;
    if (p.duet) t.duet = p.duet;
    if (p.relic) t.relic = p.relic;
    for (const id of p.team) {
      const skill = p.tactics?.[id];
      if (skill) (t.tactics ??= {})[id] = skill;
    }
  }
  function collectCards(C, st, input, allowDuet) {
    const { team, deck: deck2, cleared, mix: mix2, tactics, relic, reserve, duet } = input;
    const p = { ...C.initial(), team: team.slice(), cleared }, local = { ...st, campaign: p };
    if (!C.equipDeck(p, deck2, mix2)) return null;
    if (tactics !== void 0) {
      if (!record(tactics) || !Object.keys(tactics).length || Object.keys(tactics).length > 2) return null;
      for (const [id, key2] of Object.entries(tactics)) {
        if (String(+id) !== id || !team.includes(+id) || !skillKey(key2) || !C.equip(local, +id, key2))
          return null;
      }
    }
    if (relic !== void 0 && (!relic || reserve !== void 0 || !C.equipRelic(local, relic))) return null;
    if (reserve !== void 0 && (!reserve || !C.equipReserve(local, reserve))) return null;
    if (duet !== void 0 && (!duet || !allowDuet || reserve !== void 0 || relic !== void 0 || !C.equipDuet(local, duet))) return null;
    const crew = p.team.flatMap((id) => C.heroCards(id, p)).concat(C.deckCards(deck2, p));
    if (crew.length !== 14 || new Set(crew.map((c) => c.id)).size !== 14) return null;
    return { crew, local };
  }

  // engine/relay.ts
  var unlock3 = 15;
  var watches = 3;
  var limit = watches * (1 + TURNS + 1) + watches - 1;
  var allowed = "version seed bonus cleared team deck mix tactics reserve relic duet log".split(" ");
  var integer2 = (n, min, max) => Number.isInteger(n) && n >= min && n <= max;
  var record2 = (o) => !!o && typeof o === "object" && !Array.isArray(o);
  var keys = Object.keys(lights);
  function word(seed, i) {
    let x = seed + Math.imul(i + 1, 2654435769) >>> 0;
    x = Math.imul(x ^ x >>> 16, 2146121005);
    x = Math.imul(x ^ x >>> 15, 2221713035);
    return (x ^ x >>> 16) >>> 0;
  }
  function routes(patrol, seed, cleared, crew) {
    let cursor = 0;
    const pick = (list) => list[word(seed, cursor++) % list.length];
    const chapters2 = Array.from({ length: Math.floor(cleared / 5) }, (_, i) => i + 1);
    const result = [];
    let recent = [];
    for (let w = 0; w < watches; w++) {
      const pair = [];
      for (let k = 0; k < 2; k++) {
        const chapter = pick(chapters2.filter((n) => n !== pair[0]?.stage.chapter));
        const stage = patrol[chapter * 5 - 3 + w];
        const eligible = keys.filter((id) => !recent.includes(id) && id !== pair[0]?.light);
        const useful = eligible.filter((id) => canLight(id, crew, stage.cards) && canLight(id, stage.cards, crew));
        const light2 = pick(useful.length ? useful : eligible);
        pair.push({ stage, light: light2 });
      }
      recent = pair.map((x) => x.light);
      result.push(pair);
    }
    return result;
  }
  function copy(t) {
    return {
      ...t,
      team: t.team.slice(),
      ...t.mix ? { mix: t.mix.slice() } : {},
      ...t.tactics ? { tactics: { ...t.tactics } } : {}
    };
  }
  function createRelay(C) {
    function create(st, levels, input) {
      const max = st?.campaign?.cleared;
      if (!record2(input) || Object.keys(input).some((k) => !allowed.includes(k)) || input.version !== 1 && input.version !== 2 || !integer2(max, unlock3, C.patrol.length) || !integer2(input.cleared, unlock3, max) || !integer2(input.seed, 0, 4294967295) || typeof input.log !== "string" || input.log.length > limit || !Array.isArray(input.team) || input.team.length !== 2 || !Array.isArray(st.pool?.owned) || input.team[0] === input.team[1] || !Array.from(input.team).every((id) => integer2(id, 1, 8) && st.pool.owned.includes(id)) || !integer2(input.bonus, 0, C.bonus(input.team, levels)))
        return null;
      const result = collectCards(C, st, input, input.version >= 2);
      if (!result) return null;
      const { local, crew } = result, cleared = input.cleared;
      const ticket = copy({ ...input, log: "" });
      return {
        ticket,
        phase: "route",
        watch: 1,
        battle: null,
        path: [],
        routes: routes(C.patrol, input.seed, cleared, crew),
        deal: (id, seed, active) => C.supply(local, id, ticket.bonus, seed, active, ticket.version)
      };
    }
    function open(st, levels, seed) {
      const p = st?.campaign;
      if (!Array.isArray(p?.team) || p.team.length !== 2) return null;
      const t = {
        version: 2,
        seed,
        cleared: p.cleared,
        team: p.team,
        deck: p.deck,
        bonus: C.bonus(p.team, levels),
        log: ""
      };
      freezeGear(p, t);
      return create(st, levels, t);
    }
    function pick(run, side) {
      if (run.phase !== "route" || side !== 0 && side !== 1) return null;
      const choice = run.routes[run.watch - 1][side];
      const previous = run.path.at(-1)?.b.light.at(-1);
      const active = previous ? [previous, choice.light] : [choice.light];
      const b = run.deal(choice.stage.id, word(run.ticket.seed, 100 + run.watch), active);
      if (!b) return null;
      run.phase = "play";
      run.battle = b;
      run.path.push({ side, b });
      run.ticket.log += side ? "R" : "L";
      return b;
    }
    function act(run, a) {
      const b = run.battle;
      if (run.phase !== "play" || !b || a?.type !== "play" && a?.type !== "swap") return [];
      const events = C.act(b, a);
      if (!events.length) return events;
      const alphabet = a.type === "swap" ? "abcdef" : a.boost ? "ABCDEF" : "123456";
      run.ticket.log += alphabet[a.index];
      if (b.phase === "done") run.phase = run.watch === watches ? "done" : "result";
      return events;
    }
    function next(run) {
      if (run.phase !== "result") return false;
      run.phase = "route";
      run.watch++;
      run.ticket.log += "+";
      run.battle = null;
      return true;
    }
    function view(run) {
      const history = run.path.map(({ side, b }) => ({
        side,
        stageId: b.stageId,
        light: b.light.slice(),
        turn: b.turn,
        winner: b.winner,
        reason: b.reason
      }));
      const wins = history.filter((s) => s.winner === "player").length;
      return {
        phase: run.phase,
        watch: run.watch,
        wins,
        history,
        won: run.phase === "done" ? wins >= 2 : null,
        routes: run.routes.map((pair) => pair.map((c) => ({ ...c }))),
        battle: run.battle ? C.view(run.battle) : null
      };
    }
    function save(run) {
      return copy(run.ticket);
    }
    function decode2(c) {
      if (/[1-6]/.test(c)) return { type: "play", index: +c - 1 };
      if (/[a-f]/.test(c)) return { type: "swap", index: "abcdef".indexOf(c) };
      if (/[A-F]/.test(c)) return { type: "play", index: "ABCDEF".indexOf(c), boost: true };
      return null;
    }
    function walk(st, levels, ticket, steps) {
      const r = create(st, levels, ticket);
      if (!r) return null;
      for (const c of ticket.log) {
        if (c === "L" || c === "R") {
          const side = c === "L" ? 0 : 1;
          const b = pick(r, side);
          if (!b) return null;
          steps?.push({ type: "pick", watch: r.watch, side, after: C.view(b) });
        } else if (c === "+") {
          if (!next(r)) return null;
          steps?.push({ type: "next", watch: r.watch });
        } else {
          const action = decode2(c), b = r.battle;
          if (!action || !b) return null;
          const before = steps ? C.view(b) : null;
          const events = act(r, action);
          if (!events.length) return null;
          if (before) steps?.push({ type: "act", watch: r.watch, action, before, events, after: C.view(b) });
        }
      }
      return r;
    }
    function restore(st, levels, ticket) {
      return walk(st, levels, ticket);
    }
    function replay(st, levels, ticket) {
      const steps = [];
      const r = walk(st, levels, ticket, steps);
      if (!r) return null;
      return { ...view(r), steps, frames: r.path.map((x) => C.review(x.b)) };
    }
    return Object.freeze({ unlock: unlock3, limit, lights, open, pick, act, next, view, save, restore, replay });
  }

  // engine/progression.ts
  function xp(st, id) {
    return (st.xp[id] || 0) + 30 * (st.pool.copies[id] || 0);
  }
  function rank(experience) {
    return 1 + Math.floor(experience / 100);
  }
  function expedition(st, team, result, boss) {
    if (!result.win || team.length !== 2 || team[0] === team[1] || !team.every((id) => st.pool.owned.includes(id))) throw new Error("远征结算缺少有效的获胜队伍");
    const { stageId, first, newTactics = [] } = result;
    const grant = globalThis.StarportRules?.("journey.promote", {
      stage: stageId,
      first,
      boss,
      tickets: result.tickets,
      owned: st.pool.owned.includes(3),
      team: team.map((id) => ({
        id,
        xp: st.xp[id] || 0,
        copies: st.pool.copies[id] || 0,
        bond: st.bonds[id] || 0,
        learned: newTactics.find((card2) => card2.hero === id)?.name || ""
      }))
    });
    const { join, tickets, ...receipt2 } = grant ?? legacyGrant(st, team, result, boss);
    if (join) st.pool.owned.push(3);
    st.pool.tickets += tickets;
    for (const g of receipt2.growth) {
      st.xp[g.id] = (st.xp[g.id] || 0) + receipt2.xp;
      st.bonds[g.id] = g.bond;
    }
    return receipt2;
  }
  function legacyGrant(st, team, result, boss) {
    const { stageId, first, newTactics = [] } = result;
    const amount = first ? boss ? 70 : 45 : boss ? 20 : 12;
    const friendship = first ? 2 : 1;
    const recruit = first && stageId === 3;
    const duplicate = recruit && st.pool.owned.includes(3);
    const messages = [];
    if (recruit) messages.push(duplicate ? "绯雪已结契 · 另赠契约信 × 1" : "结契 SSR · 绯雪");
    if (first && stageId === 5) messages.push("解锁伙伴援护");
    const growth = team.map((id) => {
      const skill = newTactics.find((card2) => card2.hero === id);
      const from = xp(st, id);
      const bonus = skill ? 2 : 0;
      return {
        id,
        from,
        to: from + amount,
        bonus,
        learned: skill?.name || "",
        bond: (st.bonds[id] || 0) + friendship + bonus
      };
    });
    return {
      join: recruit && !duplicate,
      tickets: result.tickets + Number(duplicate),
      xp: amount,
      bond: friendship,
      bonus: messages,
      growth,
      dispatch: first && boss
    };
  }
  var progression = Object.freeze({ xp, rank, expedition });

  // engine/watchbook.ts
  var initial = () => ({ version: 1, nights: 0, defended: 0, perfect: 0, lamps: [] });
  var fields = /* @__PURE__ */ new Set([...Object.keys(initial()), "active", "last"]);
  var count2 = (n) => Number.isSafeInteger(n) && n >= 0 && n < Number.MAX_SAFE_INTEGER - 1;
  function createWatchbook(R) {
    const size = Object.keys(R.lights).length;
    const current = /* @__PURE__ */ new WeakMap();
    function resume(st, levels) {
      const ticket = st.patrol?.active;
      if (!ticket) return null;
      const run = R.restore(st, levels, ticket);
      if (run) current.set(run, ticket);
      return run;
    }
    function begin(st, levels, seed) {
      if (st.patrol?.active) return null;
      if (st.patrol?.last?.seed === seed) seed = seed + 1 >>> 0;
      const run = R.open(st, levels, seed);
      if (!run) return null;
      const book = st.patrol ??= initial();
      book.active = R.save(run);
      current.set(run, book.active);
      return run;
    }
    function abort(st) {
      if (!st.patrol?.active) return false;
      delete st.patrol.active;
      if (!st.patrol.nights) delete st.patrol;
      return true;
    }
    function lit2(run) {
      return [...new Set(run.path.filter(({ b }) => b.winner === "player").map(({ b }) => b.light.at(-1)))];
    }
    function record3(st, run) {
      const book = st.patrol;
      if (!book?.active || current.get(run) !== book.active) return null;
      const ticket = R.save(run), previous = book.active;
      if (previous.seed !== ticket.seed || previous.log.length + 1 !== ticket.log.length || !ticket.log.startsWith(previous.log)) return null;
      if (run.phase !== "done") {
        book.active = ticket;
        current.set(run, ticket);
        return null;
      }
      const { wins } = R.view(run);
      const fresh2 = lit2(run).filter((id) => !book.lamps.includes(id));
      const reward = globalThis.StarportRules?.("journey.patrol", {
        wins,
        fresh: fresh2.length,
        lamps: book.lamps.length,
        total: size
      });
      const bonus = reward?.bonus ?? (fresh2.length && book.lamps.length + fresh2.length === size ? 2 : 0);
      const tickets = reward?.tickets ?? Math.max(0, wins - 1) + bonus;
      const xp2 = reward?.xp ?? wins * 12, bond = reward?.bond ?? (wins >= 2 ? 1 : 0);
      delete book.active;
      book.last = ticket;
      book.lamps.push(...fresh2);
      book.nights++;
      if (wins >= 2) book.defended++;
      if (wins === 3) book.perfect++;
      st.pool.tickets += tickets;
      for (const id of ticket.team) {
        if (xp2) st.xp[id] = (st.xp[id] || 0) + xp2;
        if (bond) st.bonds[id] = (st.bonds[id] || 0) + bond;
      }
      return { wins, tickets, xp: xp2, bond, fresh: fresh2, bonus };
    }
    function valid(st) {
      const d = st.patrol;
      if (!d || d.version !== 1 || Object.keys(d).some((k) => !fields.has(k)) || ![d.nights, d.defended, d.perfect].every(count2) || d.nights < d.defended || d.defended < d.perfect || !Array.isArray(d.lamps) || d.lamps.length > size || new Set(d.lamps).size !== d.lamps.length || d.lamps.some((id) => typeof id !== "string" || !Object.hasOwn(R.lights, id)) || d.lamps.length > d.nights + d.defended + d.perfect || !d.last && !d.active || d.defended && !d.lamps.length) return false;
      const levels = (id) => progression.rank(progression.xp(st, id));
      if (Object.hasOwn(d, "active")) {
        const live2 = R.restore(st, levels, d.active);
        if (!live2 || live2.phase === "done" || live2.ticket.seed === d.last?.seed) return false;
      }
      if (!d.nights) return !Object.hasOwn(d, "last");
      if (!d.last) return false;
      const prior = R.restore(st, levels, d.last);
      if (!prior || prior.phase !== "done") return false;
      const { wins } = R.view(prior);
      const previous = d.defended - Number(wins >= 2);
      const perfect = d.perfect - Number(wins === 3);
      if (perfect < 0 || previous < perfect || previous >= d.nights) return false;
      const found = lit2(prior);
      return found.every((id) => d.lamps.includes(id)) && d.lamps.length - found.length <= d.nights - 1 + previous + perfect;
    }
    return Object.freeze({ begin, resume, abort, record: record3, valid });
  }

  // engine/draft.ts
  function mix(...parts) {
    let h = 2166136261;
    for (const k of parts) {
      h = Math.imul(h ^ k, 2246822507);
      h = Math.imul(h ^ h >>> 16, 3266489909);
      h ^= h >>> 13;
    }
    return h >>> 0;
  }
  function drawTable(pool, choose, root, player, enemy, picks, next) {
    if (player.length !== 10 || enemy.length !== 10 || pool.length < 12 || typeof picks !== "string" || picks.length > 8 || picks.length % 2 || /[^012]/.test(picks) || next !== void 0 && (picks.length === 8 || !Number.isInteger(next) || next < 0 || next > 2)) return null;
    const bag = pool.slice(), history = [];
    const lead2 = mix(root, 2, 0) & 1;
    for (let r = 0; r < 4; r++) {
      const first = r % 2 === lead2;
      for (let i = r * 3; i < (r + 1) * 3; i++) {
        const j = i + Math.floor(mix(root, 1, i) / 4294967296 * (bag.length - i));
        [bag[i], bag[j]] = [bag[j], bag[i]];
      }
      const offer = bag.slice(r * 3, r * 3 + 3);
      let taken = first ? -1 : choose(offer, enemy.slice(), player.slice());
      if (!first) enemy.push(offer[taken]);
      const saved = r * 2 < picks.length;
      const index = saved ? Number(picks[r * 2]) : next;
      if (index === void 0) return { picks, table: { round: r + 1, first, offer, taken, player, enemy, history } };
      if (index === taken) return null;
      player.push(offer[index]);
      if (first) {
        const available3 = offer.filter((_, i) => i !== index);
        const reply = available3[choose(available3, enemy.slice(), player.slice())];
        enemy.push(reply);
        taken = offer.indexOf(reply);
      }
      if (saved) {
        if (Number(picks[r * 2 + 1]) !== taken) return null;
      } else {
        picks += String(index) + taken;
        next = void 0;
      }
      history.push({ first, own: offer[index], foe: offer[taken], out: offer[3 - index - taken] });
    }
    const tactics = (list) => Object.freeze(list.slice(10).map((c) => c.id));
    const selection = Object.freeze({ player: tactics(player), enemy: tactics(enemy) });
    return { picks, table: { round: 4, first: history[3].first, offer: [], taken: -1, player, enemy, history, selection } };
  }

  // engine/rival.ts
  var pairs = [
    [
      1,
      "连携",
      [2, "dawn", "弦月听潮", "璃歌回复后，下一支月箭很容易穿盾。"],
      [7, "wing", "夜莺引弦", "第一拍别被打伤，防住追击再用光压制风、月。", 1, "glass", 0, { 1: "echo" }]
    ],
    [
      2,
      "续航",
      [5, "tide", "浪中红莲", "掌心火印会蓄势。留一张月牌，兼顾水和火。"],
      [8, "tide", "珠光长垒", "银螺与重盾都能挡伤，轮换月牌绕开防线。", 2, "nova", 0, { 2: "vow" }]
    ],
    [
      3,
      "强攻",
      [8, "dawn", "白羽长锋", "遇到破阵招式，先试试纯攻或回复。"],
      [4, "oath", "樱火落星", "枪刃专破护盾，龙星擅长终击。第三拍就设法收局。", 1, "nova", 2, { 3: "echo" }]
    ],
    [
      4,
      "蓄势",
      [1, "cinder", "坠星弓火", "紫弦拉弓后，焰姬的火连携会带上蓄势。"],
      [6, "nova", "镜中赤龙", "月镜反伤、火术蓄势。把穿盾留给瑶光。", 2, "oath", 1]
    ],
    [
      5,
      "蓄势",
      [3, "cinder", "点火惊铃", "踏枝也能蓄势，下一张火牌才是重头戏。"],
      [8, "oath", "圣火双印", "水克火也克光。预留回复，扛住莲火与终击。", 0, "nova", 0]
    ],
    [
      6,
      "反击",
      [5, "tide", "镜中红莲", "用穿盾避开镜面反伤，把水牌留给绛雪。"],
      [2, "glass", "折光潮音", "水月交替时，试试风牌抢攻。遇镜盾再接月。", 2, "wing", 1, { 2: "vow" }]
    ],
    [
      7,
      "追击",
      [4, "wing", "疾风赤翼", "开局护住生命，能拖慢夜莺的追击。"],
      [2, "wing", "雨夜逐影", "飞刃穿盾之后要尽快回复。别让她连续追击。", 0, "glass", 0, { 2: "echo" }]
    ],
    [
      8,
      "守势",
      [6, "dawn", "长夜银盾", "以水攻光、以光攻月。留意格挡反伤。"],
      [7, "nova", "风前剑垒", "火克风、光。留住一张火牌等她架盾或追击。", 0, "glass", 0]
    ]
  ];
  var offset = 30;
  var limit2 = 3 * (TURNS + 1) + 2;
  function rivalId(id) {
    return Number.isInteger(id) && id > offset && id <= offset + pairs.length;
  }
  var keys2 = "version captain tier seed log cleared team deck mix tactics".split(" ");
  var draftKeys = "version captain tier seed log cleared team deck pool picks".split(" ");
  var object = (v) => v && typeof v === "object" && !Array.isArray(v);
  var integer3 = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
  function copy2(t) {
    return {
      ...t,
      team: t.team.slice(),
      ...t.mix ? { mix: [...t.mix] } : {},
      ...t.tactics ? { tactics: { ...t.tactics } } : {}
    };
  }
  function encode(a) {
    if (a.type === "play") return (a.boost ? "ABCDEF" : "123456")[a.index];
    if (a.type === "swap") return "abcdef"[a.index];
    return a.type === "next" ? "+" : "-";
  }
  function decode(c) {
    if (c === "+") return { type: "next" };
    if (c === "-") return { type: "pass" };
    if ("abcdef".includes(c)) return { type: "swap", index: "abcdef".indexOf(c) };
    const i = "123456ABCDEF".indexOf(c);
    return { type: "play", index: i % 6, boost: i >= 6 };
  }
  function createRival(g) {
    const rule = "双方零盾开局，双归零同盾比溢伤。保留专属和构筑，信物、援护及等级盾暂不生效。";
    const draftRule = "双方各带 10 张基础角色牌，轮流先选，各取 4 张战术。零盾开局，不带专属和其他配装。";
    const tactics = new Map(g.pool.map((c) => [c.id, c]));
    function make(tier) {
      return Object.freeze(
        pairs.map(([a, style, basic, champion]) => {
          const [b, deck2, title, tip] = tier === "spar" ? basic : champion;
          const hero2 = g.heroes[a], element = hero2.element;
          const p = { team: [a, b], deck: deck2, cleared: 30 };
          if (tier === "crown") {
            const [, , , , keep, sub, omit, skills] = champion;
            p.mix = makeMix(deck2, keep, sub, omit, 30);
            if (skills) p.tactics = Object.freeze({ ...skills });
          }
          const cards2 = tier === "draft" ? g.roster(p).slice(0, 10) : g.roster(p);
          Object.freeze(p.team);
          if (p.mix) Object.freeze(p.mix);
          return Object.freeze({
            ...p,
            id: offset + a,
            captain: a,
            tier,
            name: hero2.name,
            title,
            style,
            tip: tier === "draft" && a === 2 ? "水和光能轮换加盾。考虑抢穿盾牌，或用月、火拆开防线。" : tip,
            rule: tier === "draft" ? draftRule : rule,
            chapter: { 火: 1, 水: 2, 风: 3, 月: 4, 光: 5 }[element],
            boss: false,
            art: "mirror",
            element,
            cards: Object.freeze(cards2),
            elements: Object.freeze([...new Set(cards2.map((c) => c.element))])
          });
        })
      );
    }
    const spar = make("spar"), crown = make("crown"), draft = make("draft");
    function list(tier = "spar") {
      return tier === "spar" ? spar : tier === "crown" ? crown : tier === "draft" ? draft : [];
    }
    function stage(id, tier, selection) {
      const foe = list(tier)[id - offset - 1];
      if (!foe || tier !== "draft" || !selection) return foe;
      if (!Array.isArray(selection.enemy)) return void 0;
      const extra = selection.enemy.map((k) => tactics.get(k));
      if (extra.length !== 4 || new Set(extra).size !== 4 || extra.some((c) => !c)) return void 0;
      const cards2 = Object.freeze(foe.cards.concat(extra));
      return Object.freeze({ ...foe, cards: cards2, elements: Object.freeze([...new Set(cards2.map((c) => c.element))]) });
    }
    function act(run, a) {
      if (!run?.battle || run.ticket.log.length >= limit2) return [];
      const events = g.act(run.battle, a);
      if (events.length) run.ticket.log += encode(a);
      return events;
    }
    function legal(st, t) {
      return !(!object(t) || Object.keys(t).some((k) => !(t.tier === "draft" ? draftKeys : keys2).includes(k)) || t.version !== 1 || !integer3(t.captain, 1, pairs.length) || !["spar", "crown", "draft"].includes(t.tier) || !integer3(t.seed, 0, 4294967295) || typeof t.log !== "string" || t.log.length > limit2 || /[^1-6a-fA-F+\-]/.test(t.log) || !integer3(st?.campaign?.cleared, 0, 30) || !integer3(t.cleared, 0, st.campaign.cleared) || !Array.isArray(st.pool?.owned) || !g.validTeam(t.team, st.pool.owned));
    }
    function table(st, t, next) {
      if (!legal(st, t) || t.tier !== "draft" || !integer3(t.pool, 0, 4294967295) || t.deck !== "dawn" || next !== void 0 && t.log.length) return null;
      const us = g.roster({ deck: "dawn", team: t.team, cleared: t.cleared }).slice(0, 10);
      const them = draft[t.captain - 1].cards.slice();
      return drawTable(g.pool, g.choose, t.pool, us, them, t.picks, next);
    }
    function restore(st, t) {
      if (!legal(st, t)) return null;
      const selection = t.tier === "draft" ? table(st, t)?.table.selection : void 0;
      if (t.tier === "draft" && !selection) return null;
      const p = { team: t.team.slice(), cleared: t.cleared, deck: t.deck };
      const local = { ...st, campaign: p };
      if (!g.equipDeck(p, t.deck, t.mix)) return null;
      if (t.tactics !== void 0) {
        if (!object(t.tactics) || !Object.keys(t.tactics).length) return null;
        for (const [id, key2] of Object.entries(t.tactics)) {
          if (String(+id) !== id || !p.team.includes(+id) || !skillKey(key2) || !g.equip(local, +id, key2))
            return null;
        }
      }
      const battle = g.launch(local, list(t.tier)[t.captain - 1], t.seed, selection);
      if (!battle) return null;
      const run = { battle, ticket: copy2({ ...t, log: "" }) };
      for (const c of t.log) if (!act(run, decode(c)).length) return null;
      return run;
    }
    function open(st, captain, tier = "spar", seed = Math.floor(Math.random() * 4294967296)) {
      const p = st?.campaign;
      if (!Array.isArray(p?.team) || p.team.length !== 2) return null;
      const t = { version: 1, captain, tier, seed, cleared: p.cleared, team: p.team, deck: p.deck, log: "" };
      if (p.mix) t.mix = p.mix;
      for (const id of p.team) if (p.tactics?.[id]) (t.tactics ??= {})[id] = p.tactics[id];
      return restore(st, t);
    }
    return Object.freeze({ list, stage, rule, draftRule, table, open, act, save: (run) => copy2(run.ticket), restore, limit: limit2 });
  }

  // engine/draft-pick.ts
  function draftIndex(offer, mine, theirs, strong, potential) {
    const choice = globalThis.StarportRules?.("combat.draft", {
      offer: offer.map((c) => ({ element: c.element, power: potential(c) })),
      mine: mine.map((c) => c.element),
      theirs: theirs.map((c) => c.element)
    });
    if (typeof choice === "number") return choice;
    const grade = (c, opposition) => {
      let edge = 0;
      for (const x of opposition) {
        if (strong[c.element].includes(x.element)) edge++;
        else if (strong[x.element].includes(c.element)) edge--;
      }
      return potential(c) + 3 * edge / opposition.length;
    };
    const replies = offer.length === 3 ? offer.map((c) => grade(c, mine)) : null;
    let best = -Infinity, index = -1;
    offer.forEach((c, i) => {
      const cost = replies ? Math.max(...replies.filter((_, j) => j !== i)) : 0;
      const value = grade(c, theirs) - 0.7 * cost;
      if (value > best) {
        best = value;
        index = i;
      }
    });
    return index;
  }

  // engine/league.ts
  var fresh = () => ({ version: 1, spar: [], crown: [], played: 0, wins: 0 });
  var fields2 = /* @__PURE__ */ new Set([...Object.keys(fresh()), "active", "last", "draft", "picking"]);
  var counter = (n) => Number.isSafeInteger(n) && n >= 0 && n < Number.MAX_SAFE_INTEGER - 1;
  function createLeague(R) {
    const unlock4 = 5, elite = 10, total2 = R.list().length;
    const leases = /* @__PURE__ */ new WeakMap();
    function eligible(st, id, tier) {
      return !!st?.campaign && Number.isInteger(id) && id >= 1 && id <= total2 && (tier === "spar" ? st.campaign.cleared >= unlock4 : (tier === "draft" || tier === "crown") && st.campaign.cleared >= (tier === "draft" ? unlock4 : elite) && !!st.duels?.spar?.includes?.(id));
    }
    function restore(st, ticket) {
      if (!ticket || ticket.cleared < (ticket.tier === "crown" ? elite : unlock4) || !eligible(st, ticket.captain, ticket.tier)) return null;
      return R.restore(st, ticket);
    }
    function resume(st) {
      const ticket = st.duels?.active;
      if (!ticket || st.duels?.picking) return null;
      const run = restore(st, ticket);
      if (run && run.battle.phase !== "done") {
        leases.set(run, ticket);
        return run;
      }
      return null;
    }
    function begin(st, captain, tier, seed, draft = st.campaign) {
      if (st.duels?.active || st.duels?.picking || tier === "draft" || !eligible(st, captain, tier)) return null;
      if (seed === st.duels?.last?.seed) seed = seed + 1 >>> 0;
      const run = R.open({ ...st, campaign: { ...draft, cleared: st.campaign.cleared } }, captain, tier, seed);
      if (!run) return null;
      const d = st.duels ??= fresh();
      d.active = R.save(run);
      leases.set(run, d.active);
      return run;
    }
    function seat(st, captain, team, seed, pool) {
      const d = st.duels;
      if (!d || d.picking || d.active || !eligible(st, captain, "draft") || !Array.isArray(team)) return null;
      if (seed === d.last?.seed) seed = seed + 1 >>> 0;
      const t = {
        version: 1,
        captain,
        tier: "draft",
        team: [...team],
        deck: "dawn",
        cleared: st.campaign.cleared,
        pool,
        seed,
        log: "",
        picks: ""
      };
      const q = R.table(st, t);
      if (!q) return null;
      d.picking = t;
      return q.table;
    }
    function current(st) {
      const t = st?.duels?.picking;
      if (!t || t.log !== "" || t.cleared < unlock4 || st.duels?.active || t.seed === st.duels?.last?.seed || !eligible(st, t.captain, "draft")) return null;
      return R.table(st, t)?.table ?? null;
    }
    function select(st, round, index) {
      const d = st.duels, t = d?.picking;
      if (!d || !t || !Number.isInteger(index) || current(st)?.round !== round) return null;
      const q = R.table(st, t, index);
      if (!q) return null;
      d.picking = { ...t, picks: q.picks };
      return q.table;
    }
    function enter(st) {
      const d = st.duels, t = d?.picking;
      if (!d || !t || !current(st)?.selection) return null;
      const run = restore(st, t);
      if (!run) return null;
      d.active = t;
      delete d.picking;
      leases.set(run, t);
      return run;
    }
    function abort(st) {
      if (!st.duels?.active && !st.duels?.picking) return false;
      delete st.duels.active;
      delete st.duels.picking;
      if (!st.duels.played) delete st.duels;
      return true;
    }
    function prize(tier, win, first) {
      const result = globalThis.StarportRules?.("journey.event", { kind: tier, win, first });
      if (result) return result;
      if (!win) return { win: false, first: false, xp: 0, tickets: 0, bond: 0 };
      return { win, first, xp: first ? tier === "crown" ? 40 : tier === "draft" ? 30 : 20 : 12, tickets: first ? tier === "crown" ? 2 : 1 : 0, bond: first ? 1 : 0 };
    }
    function record3(st, run) {
      const d = st.duels, previous = d?.active;
      if (!d || !previous || leases.get(run) !== previous) return null;
      const { log, seed } = run.ticket;
      if (seed !== previous.seed || typeof log !== "string" || log.length !== previous.log.length + 1 || !log.startsWith(previous.log)) return null;
      const t = { ...previous, log };
      if (run.battle.phase !== "done") {
        d.active = t;
        leases.set(run, t);
        return null;
      }
      delete d.active;
      d.last = t;
      d.played++;
      const result = prize(t.tier, run.battle.winner === "player", !d[t.tier]?.includes(t.captain));
      if (result.first) (d[t.tier] ??= []).push(t.captain);
      if (result.win) {
        d.wins++;
        st.pool.tickets += result.tickets;
        for (const id of t.team) {
          st.xp[id] = (st.xp[id] || 0) + result.xp;
          if (result.bond) st.bonds[id] = (st.bonds[id] || 0) + result.bond;
        }
      }
      return result;
    }
    function valid(st) {
      const d = st?.duels;
      if (!d || !st.campaign || !st.pool || st.campaign.cleared < unlock4 || d.version !== 1 || Object.keys(d).some((k) => !fields2.has(k)) || !counter(d.played) || !counter(d.wins) || d.wins > d.played || !d.active && !d.last) return false;
      for (const type of ["spar", "crown", "draft"]) {
        if (type === "draft" && !Object.hasOwn(d, type)) continue;
        const list = d[type];
        if (!Array.isArray(list) || list.length > total2 || new Set(list).size !== list.length || !list.every((id) => eligible(st, id, type))) return false;
      }
      const cleared = d.spar.length + d.crown.length + (d.draft?.length || 0);
      if (cleared > d.wins || !!cleared !== !!d.wins) return false;
      if (Object.hasOwn(d, "picking") && !current(st)) return false;
      if (Object.hasOwn(d, "active")) {
        const live2 = restore(st, d.active);
        if (!live2 || live2.battle.phase === "done" || live2.ticket.seed === d.last?.seed) return false;
      }
      if (!d.played) return !Object.hasOwn(d, "last");
      const t = d.last;
      if (!t) return false;
      const last = restore(st, t);
      if (!last || last.battle.phase !== "done") return false;
      if (last.battle.winner === "player") return !!d.wins && !!d[t.tier]?.includes(t.captain);
      return d.wins < d.played;
    }
    return Object.freeze({ unlock: unlock4, elite, total: total2, eligible, begin, seat, current, select, enter, abort, record: record3, resume, valid, prize });
  }

  // engine/crossing.ts
  var LIMIT = TURNS * 2;
  var LANES = [0, 1];
  function fleet(hp, shield = 0) {
    const tower = () => ({ hp, maxHp: hp, shield, charge: 0, last: "" });
    return { energy: 0, towers: [tower(), tower()] };
  }
  function live(s) {
    return (s.towers[0].hp ? 1 : 0) + (s.towers[1].hp ? 1 : 0);
  }
  function light(s) {
    return s.towers[0].hp + s.towers[1].hp;
  }
  function guard(s) {
    return s.towers[0].shield + s.towers[1].shield;
  }
  function outcome(s) {
    const { player: a, enemy: b } = s;
    if (s.beat <= LIMIT && light(a) && light(b)) return null;
    const score = live(a) - live(b) || light(a) - light(b) || guard(a) - guard(b) || (s.tiebreak ? s.tiebreak.player - s.tiebreak.enemy : 0);
    return score > 0 ? "player" : score < 0 ? "enemy" : "draw";
  }
  function openLane(s, i) {
    return !!(s.player.towers[i].hp || s.enemy.towers[i].hp);
  }
  function vacant(vs) {
    return { id: "", element: vs.element, name: "留守", kind: "", hero: 0, attack: 0, shield: 0, heal: 0 };
  }
  function deploy(s, i, posted) {
    const t = s.towers[i];
    return {
      hp: t.hp,
      maxHp: t.hp ? t.maxHp : 0,
      shield: t.shield,
      last: posted ? t.last : "",
      charge: posted ? t.charge : 0,
      energy: posted ? s.energy : 0
    };
  }
  function retain(s, i, c, r) {
    const old = s.towers[i];
    const hp = old.hp ? r.hp : 0;
    s.towers[i] = {
      hp,
      maxHp: old.maxHp,
      shield: hp ? r.shield : 0,
      charge: c.id ? r.charge : old.charge,
      last: c.id ? c.element : old.last
    };
    if (c.id) s.energy = r.energy;
  }
  function copy3(s) {
    return { towers: [s.towers[0], s.towers[1]], energy: s.energy };
  }
  function crossing(solve) {
    return function resolve(s, a, b, detail = true) {
      const after4 = { beat: s.beat + 1, player: copy3(s.player), enemy: copy3(s.enemy) };
      const results = [null, null];
      for (const i of LANES) {
        if (i !== a.lane && i !== b.lane) continue;
        const pc = i === a.lane ? a.card : vacant(b.card);
        const ec = i === b.lane ? b.card : vacant(a.card);
        const me = deploy(s.player, i, !!pc.id), them = deploy(s.enemy, i, !!ec.id);
        const t = solve(me, them, pc, ec, 1 + (s.beat - 1) % TURNS, 0, detail, me.energy === ENERGY_MAX);
        retain(after4.player, i, pc, t.player);
        retain(after4.enemy, i, ec, t.enemy);
        results[i] = t;
      }
      if (!light(after4.player) && !light(after4.enemy)) {
        const excess = after4.tiebreak = { player: 0, enemy: 0 };
        for (const i of LANES) {
          const r = results[i];
          if (!r) continue;
          const a2 = s.player.towers[i].hp, b2 = s.enemy.towers[i].hp;
          if (b2) excess.player += Math.max(0, r.player.damage - b2 - r.enemy.heal);
          if (a2) excess.enemy += Math.max(0, r.enemy.damage - a2 - r.player.heal);
        }
      }
      const verdict2 = detail ? globalThis.StarportRules?.("combat.harbor", after4) : void 0;
      return { after: after4, results, winner: verdict2 ? verdict2.winner : outcome(after4) };
    };
  }

  // engine/harbormaster.ts
  function worth(side, remain) {
    const [a, b] = side.towers;
    const prep = remain ? Math.min(1, remain * 0.55) : 0;
    const cover = remain ? Math.min(1, remain * 0.65) : 0.16;
    const energy2 = side.energy === 3 ? 2.4 : side.energy * 0.61;
    const stock = Math.max(a.charge, b.charge) + 0.36 * Math.min(a.charge, b.charge);
    const risk = Math.min(a.hp, b.hp);
    return light(side) + (remain < 2 ? 18 : 10) * live(side) + cover * 0.58 * Math.min(guard(side), 12) + prep * (stock * 0.85 + energy2 + (+!!a.last + +!!b.last) * 0.8) + (risk && risk <= 8 ? -0.33 * (9 - risk) : 0);
  }
  function evaluate(move) {
    const { after: s, winner: w } = move;
    if (w) return w === "draw" ? 0 : w === "enemy" ? 400 : -400;
    const remain = LIMIT + 1 - s.beat;
    return worth(s.enemy, remain) - worth(s.player, remain);
  }
  function estimate(scores, size) {
    scores.sort((a, b) => a - b);
    const n = scores.length, k = Math.min(n, size);
    let chance = k / n, sum = 0;
    for (let i = 0; i <= n - k; i++) {
      sum += chance * scores[i];
      if (i < n - k) chance *= (n - i - k) / (n - i - 1);
    }
    return sum;
  }
  function declare(s, hand, unplayed, resolve, depth) {
    let best, high = -Infinity;
    const lanes = LANES.filter((i) => openLane(s, i));
    for (const card2 of hand) for (const lane of lanes) {
      const move = { card: card2, lane };
      const responses = unplayed.map((answer) => {
        let bestReply = Infinity;
        for (const i of lanes) {
          const value = evaluate(resolve(s, { card: answer, lane: i }, move, false));
          if (value < bestReply) bestReply = value;
        }
        return bestReply;
      });
      const keep = s.beat % TURNS ? (card2.finish ?? 0) * 0.5 : 0;
      const score = estimate(responses, depth) - keep;
      if (!best || score > high) {
        best = move;
        high = score;
      }
    }
    if (!best) throw Error("没有可用航道");
    return best;
  }

  // engine/harbor.ts
  var formations = [
    [3, "spar", 10, "白帆初试", "穿盾枪能越过余盾。她若守在东塔，可尝试发兵西塔。", 1, 24, 0],
    [5, "spar", 10, "点灯人", "留意红莲的蓄势。灵枪和火印还在同一路时，防住后续爆发。", 2, 26, 0],
    [7, "crown", 15, "雨中客", "夜莺会追击受损的塔。先用水牌修满灯火，下一拍就不怕追击。", 3, 27, 2],
    [2, "crown", 20, "珍珠堤", "璃歌和艾琳会轮换治疗与加盾。用月牌连携穿盾，盯紧受损的塔。", 4, 27, 2],
    [1, "crown", 25, "断弦潮", "用火或光迎击夜莺，留风牌挡紫弦的月箭。试试「星陨」的风火组合。", 4, 27, 1],
    [4, "crown", 30, "尽头的火", "提防第 4、8 拍的终击。月牌接在异色牌后能穿盾，避开瑶光的反伤。", 4, 27, 1]
  ];
  var HOME = 26;
  var HAND2 = 4;
  var noExtra = (o, fields4) => !!o && typeof o === "object" && !Array.isArray(o) && Object.keys(o).every((k) => fields4.includes(k));
  var integer4 = (x, a, b) => Number.isInteger(x) && x >= a && x <= b;
  var allowed2 = "version route seed cleared team deck mix tactics reserve relic duet line".split(" ");
  function protect(data) {
    if (!Object.isFrozen(data)) {
      for (const x of Object.values(data)) if (x && typeof x === "object") protect(x);
      Object.freeze(data);
    }
    return data;
  }
  var faces = (cards2) => cards2.map((card2) => Object.freeze({ ...card2 }));
  var signature = (t) => JSON.stringify({ ...t, line: "" });
  function receipt(t, line) {
    return {
      ...t,
      line,
      team: t.team.slice(),
      ...t.mix ? { mix: t.mix.slice() } : {},
      ...t.tactics ? { tactics: { ...t.tactics } } : {}
    };
  }
  function shuffle(cards2, seed) {
    const pile = cards2.slice();
    for (let i = pile.length - 1; i > 0; i--) {
      seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
      const j = Math.floor(seed * (i + 1) / 4294967296);
      [pile[i], pile[j]] = [pile[j], pile[i]];
    }
    return pile;
  }
  function createHarbor(c) {
    const solve = crossing(c.resolve);
    const spent = /* @__PURE__ */ new WeakSet();
    const routes2 = formations.map(([id, tier, gate2, name, tip, depth, hp, shield], index) => {
      const source = c.rival.list(tier).find((o) => o.captain === id);
      const captain = Object.freeze({ ...source, cards: Object.freeze(faces(source.cards)) });
      return Object.freeze({ n: index + 1, gate: gate2, name, tip, depth, hp, shield, captain });
    });
    Object.freeze(routes2);
    const eligible = (st, n) => integer4(n, 1, routes2.length) && integer4(st.campaign?.cleared, routes2[n - 1].gate, 30);
    function deal(st, t) {
      if (!noExtra(t, allowed2) || t.version !== 1 || !eligible(st, t.route) || !integer4(t.seed, 0, 4294967295) || typeof t.line !== "string" || t.line.length > LIMIT || /[^0-7]/.test(t.line) || !integer4(t.cleared, routes2[t.route - 1].gate, st.campaign.cleared) || !Array.isArray(t.team) || t.team.length !== 2 || t.team[0] === t.team[1] || !Array.isArray(st.pool?.owned) || !Array.from(t.team).every((id) => integer4(id, 1, 8) && st.pool.owned.includes(id))) return null;
      const list = collectCards(c, st, t, true);
      if (!list) return null;
      const route = routes2[t.route - 1], ownList = faces(list.crew);
      const pack = {
        player: shuffle(ownList, t.seed),
        enemy: shuffle(route.captain.cards, t.seed ^ 3585869713),
        ownList,
        foeList: route.captain.cards
      };
      let field = protect({ beat: 1, player: fleet(HOME), enemy: fleet(route.hp, route.shield) });
      const record3 = [];
      const choose = () => declare(field, pack.enemy.slice(0, HAND2), pack.ownList.filter((a) => !record3.some((o) => o.move.card.id === a.id)), solve, route.depth);
      let intent = Object.freeze({ ...choose(), lane: t.seed & 1 ? 1 : 0 });
      const original = receipt(t, ""), key2 = signature(t), cleared = st.harbor?.cleared?.includes?.(t.route) ?? false;
      let ticket = t, line = "";
      function preview(index, lane) {
        if (!intent || !integer4(index, 0, HAND2 - 1) || lane !== 0 && lane !== 1 || !openLane(field, lane)) return null;
        const move = { card: pack.player[index], lane };
        return { field, move, intent, preview: solve(field, move, intent) };
      }
      function advance(code) {
        const action = preview(code % HAND2, code >= HAND2 ? 1 : 0);
        if (!action) return null;
        record3.push(protect(action));
        line += code;
        pack.player.splice(code % HAND2, 1);
        pack.enemy.splice(pack.enemy.indexOf(action.intent.card), 1);
        field = action.preview.after;
        intent = action.preview.winner ? null : Object.freeze(choose());
        return action;
      }
      for (const ch of ticket.line) if (!advance(Number(ch))) return null;
      function view() {
        return {
          route,
          team: original.team.slice(),
          deck: original.deck,
          hand: pack.player.slice(0, HAND2),
          own: pack.ownList.slice(),
          theirs: pack.foeList.slice(),
          record: record3.slice(),
          field,
          intent,
          winner: outcome(field)
        };
      }
      function play(state, index, lane) {
        const log2 = state.harbor;
        if (state !== st || !log2 || log2.active !== ticket || spent.has(ticket) || ticket.line !== line || !integer4(index, 0, HAND2 - 1) || lane !== 0 && lane !== 1 || !Array.isArray(log2.cleared) || log2.cleared.includes(route.n) !== cleared || signature(ticket) !== key2) return null;
        const action = advance(index + lane * HAND2);
        if (!action) return null;
        spent.add(ticket);
        ticket = receipt(original, line);
        let prize = null;
        if (intent) log2.active = ticket;
        else {
          const win = action.preview.winner === "player";
          const first = win && !cleared;
          prize = globalThis.StarportRules?.("journey.event", { kind: "harbor", win, first }) ?? { win, first, xp: first ? 45 : win ? 12 : 0, bond: first ? 1 : 0, tickets: first ? 2 : 0 };
          delete log2.active;
          log2.last = ticket;
          if (first) log2.cleared.push(ticket.route);
          if (win) {
            state.pool.tickets += prize.tickets;
            for (const id of ticket.team) {
              state.xp[id] = (state.xp[id] || 0) + prize.xp;
              if (first) state.bonds[id] = (state.bonds[id] || 0) + prize.bond;
            }
          }
        }
        return { action, prize };
      }
      return { view, preview, play };
    }
    function valid(st) {
      const log2 = st?.harbor;
      if (!log2 || !noExtra(log2, ["cleared", "last", "active"]) || !Array.isArray(log2.cleared) || log2.cleared.length > routes2.length || new Set(log2.cleared).size !== log2.cleared.length || !Array.from(log2.cleared).every((id) => eligible(st, id))) return false;
      if (log2.active !== void 0 && !deal(st, log2.active)?.view().intent) return false;
      if (log2.last !== void 0) {
        const result = deal(st, log2.last)?.view().winner;
        if (!result || result === "player" && !log2.cleared.includes(log2.last.route)) return false;
      }
      return true;
    }
    function enter(st, route, seed) {
      const p = st.campaign;
      if (st.harbor?.active || !p || !eligible(st, route) || !Array.isArray(p.team)) return null;
      const t = { version: 1, route, seed, cleared: p.cleared, deck: p.deck, team: p.team.slice(), line: "" };
      freezeGear(p, t);
      const run = deal(st, t);
      if (!run) return null;
      (st.harbor ??= { cleared: [] }).active = t;
      return run;
    }
    function leave(st) {
      if (!st.harbor?.active) return false;
      spent.add(st.harbor.active);
      delete st.harbor.active;
      return true;
    }
    function resume(st) {
      const t = st.harbor?.active;
      const run = t && !spent.has(t) ? deal(st, t) : null;
      return run?.view().intent ? run : null;
    }
    function log(st) {
      const report = st.harbor?.last && deal(st, st.harbor.last)?.view();
      return report?.winner ? report : null;
    }
    return Object.freeze({ routes: routes2, limit: LIMIT, health: HOME, enter, resume, leave, log, valid });
  }

  // engine/formation.ts
  var slots = [1, 2, 3, 4];
  var extras = ["mix", "relic", "reserve", "duet"];
  var optional = ["tactics", ...extras];
  var fields3 = ["team", "deck", ...optional];
  var object2 = (x) => !!x && typeof x === "object" && !Array.isArray(x);
  var same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function writable(o, key2, remove) {
    const prop = Object.getOwnPropertyDescriptor(o, key2);
    if (remove) return !prop || prop.configurable;
    return prop ? prop.writable : Object.isExtensible(o);
  }
  function createFormation(c) {
    const kit = "equipDuet" in c ? c : { ...c, equipDuet: c.duets.equip };
    function rebuild(st, input) {
      const { team, deck: deck2 } = input, cleared = st.campaign?.cleared, owned = st.pool?.owned;
      if (!Number.isInteger(cleared) || cleared < 0 || cleared > 30 || !Array.isArray(owned) || !Array.isArray(team) || team.length !== 2 || team[0] === team[1] || !Array.from(team).every((id) => Number.isInteger(id) && id >= 1 && id <= 8 && owned.includes(id)) || Object.values(input).some((v) => v === void 0)) return null;
      try {
        const made = collectCards(kit, st, { ...input, cleared }, true);
        if (!made) return null;
        const p = made.local.campaign;
        const config = { team: p.team, deck: deck2 };
        if (p.mix) config.mix = p.mix;
        if (p.tactics) config.tactics = p.tactics;
        if (p.relic) config.relic = p.relic;
        if (p.reserve) config.reserve = p.reserve;
        if (p.duet) config.duet = p.duet;
        return { config, cards: made.crew };
      } catch {
        return null;
      }
    }
    function current(st) {
      const p = st?.campaign;
      if (!Array.isArray(p?.team) || p.team.length !== 2 || "tactics" in p && !object2(p.tactics)) return null;
      const input = { team: p.team, deck: p.deck };
      for (const k of extras) if (Object.hasOwn(p, k)) Object.assign(input, { [k]: p[k] });
      for (const id of p.team) if (p.tactics && Object.hasOwn(p.tactics, id))
        (input.tactics ??= {})[id] = p.tactics[id];
      return rebuild(st, input);
    }
    function read(st) {
      if (!object2(st)) return null;
      const pages = /* @__PURE__ */ new Map();
      if (!Object.hasOwn(st, "formations")) return pages;
      const rows = st.formations;
      if (!Array.isArray(rows) || !rows.length || rows.length > slots.length) return null;
      for (const row of rows) {
        if (!object2(row) || !Object.hasOwn(row, "slot") || !slots.includes(row.slot) || pages.has(row.slot) || !Object.keys(row).every((k) => k === "slot" || fields3.includes(k))) return null;
        const { slot: slot4, ...input } = row;
        const prepared = rebuild(st, input);
        if (!prepared) return null;
        pages.set(slot4, prepared);
      }
      return pages;
    }
    function valid(st) {
      return read(st) !== null;
    }
    function list(st) {
      const pages = read(st), now = current(st)?.config;
      return slots.map((slot4) => {
        const config = pages?.get(slot4)?.config ?? null;
        return { slot: slot4, config, active: !!config && same(now, config) };
      });
    }
    function preview(st, slot4) {
      const item = read(st)?.get(slot4);
      if (!item) return null;
      const { config, cards: cards2 } = item;
      return { slot: slot4, config, active: same(current(st)?.config, config), cards: cards2.map((card2) => ({ ...card2 })) };
    }
    function save(st, pages) {
      const entries = slots.flatMap((slot4) => {
        const item = pages.get(slot4);
        return item ? [{ slot: slot4, ...item.config }] : [];
      });
      if (!writable(st, "formations", !entries.length)) return false;
      if (entries.length) st.formations = entries;
      else delete st.formations;
      return true;
    }
    function store(st, slot4, replace = false) {
      if (!slots.includes(slot4) || typeof replace !== "boolean" || !st?.campaign || st.campaign.battle) return false;
      const pages = read(st), now = current(st);
      if (!pages || !now || pages.has(slot4) && (!replace || same(pages.get(slot4)?.config, now.config))) return false;
      pages.set(slot4, now);
      return save(st, pages);
    }
    function clear(st, slot4) {
      if (!st?.campaign || st.campaign.battle) return false;
      const pages = read(st);
      if (!pages?.delete(slot4)) return false;
      return save(st, pages);
    }
    function load(st, slot4) {
      const p = st?.campaign;
      if (!p || p.battle) return false;
      const target = read(st)?.get(slot4)?.config, now = current(st);
      if (!target || !now || same(now.config, target)) return false;
      const local = { ...st, campaign: { ...kit.initial(), cleared: p.cleared, team: now.config.team } };
      for (const [seat, id] of target.team.entries()) {
        const team = local.campaign.team;
        if (team[seat] === id) continue;
        if (team[1 - seat] === id) team.reverse();
        else if (!c.recruit(local, seat, id)) return false;
      }
      if (target.team.some((id, seat) => id !== local.campaign.team[seat])) return false;
      const tactics = { ...p.tactics };
      for (const id of target.team) delete tactics[id];
      Object.assign(tactics, target.tactics);
      if (Object.keys(tactics).length) target.tactics = tactics;
      if (!fields3.every((k) => writable(p, k, !Object.hasOwn(target, k)))) return false;
      for (const k of optional) if (!Object.hasOwn(target, k)) delete p[k];
      Object.assign(p, target);
      return true;
    }
    return Object.freeze({ valid, list, preview, store, load, clear });
  }

  // engine/sparring.ts
  var lessons = [
    [16, 26, "h13", "h21", "moth0", "moth3", "留住一箭", "听潮能克火，还能给下一拍加 2 攻。接一张月牌穿过磷粉和光连携留下的盾，刚好多剩 1 点生命。"],
    [18, 26, "h15", "h11", "moth1", "moth2", "弓弦上劲", "先用听风引弦。弦月穿心吃到 3 点蓄势，还会再触发 3 点爆发。两拍都是月，照样能反超。"],
    [22, 24, "dawn0", "h23", "moth3", "shell2", "晚一点回潮", "让启明星先扛住磷粉。白浪接在光牌后多回 3 点，正好补回最后一拍的损失。"],
    [20, 20, "cinder0", "cinder1", "mirror4", "mirror3", "顺风点火", "赤羽的热风克水、留下 4 点蓄势。火羽克光，再叠火连携和爆发。两张牌的顺序比单张的攻击更重要。"],
    [20, 20, "h15", "h22", "kite4", "moth5", "蛾后的烈焰", "蛾后第三拍必定加攻。珍珠水幕先挡遮日，再接月牌克火。把穿心留给第二张反而能保住优势。"],
    [18, 24, "h13", "h31", "shell1", "shell2", "蚌壳里的潮声", "迎风架枪先蓄 2，换月得穿盾，再多 2 攻。两张牌都克水，最后要比的是蓄势用在了哪一拍。"],
    [20, 24, "h11", "h35", "mirror3", "mirror1", "一枪过镜", "别急着把绝技打在折射上。千樱吹雪等镜中人出现，一枪同时吃到蓄势、风连携、克制和破阵。"],
    [14, 24, "h35", "h11", "shell0", "shell4", "风在月后", "听风引弦克水，千樱吹雪克月。沉璧的盾会反伤，穿盾枪能直接避开反击。"],
    [20, 16, "h13", "tide2", "shell2", "mirror1", "把刀藏在潮墙后", "潮墙可以先挡溺歌、蓄势。踏月回身跟在水后有穿盾，镜中人没有格挡就打不出反伤。"],
    [18, 20, "h33", "h11", "mirror1", "shell1", "蚌母的回复", "落樱刺先穿镜中人，听风引弦切月再穿一次。蚌母两拍都能治疗，不能把伤害留在壳上。"],
    [20, 24, "cinder1", "h21", "kite1", "moth2", "打断鹰群", "火羽克风，听潮克火。先被飞翎追击，第二拍切水才能把损失补回来。"],
    [24, 26, "wing1", "h22", "kite2", "kite1", "等猎手露出破绽", "珍珠水幕先架盾，给猎手留下一点伤。光矢接水加盾，又克风，还能触发追击。"],
    [22, 26, "wing1", "h31", "mirror0", "kite2", "借力回身", "用迎风架枪先压低对方生命。逐猎的光矢第二拍吃到蓄势与追击，还能用光连携接住盘旋。"],
    [20, 20, "wing1", "h23", "knight0", "knight4", "让残阳落空", "逐猎的光矢先打圣铠，白浪留给残阳。白浪不带盾，敌人少 4 点破阵，你还能触发回潮。"],
    [26, 26, "wing1", "h25", "kite5", "knight4", "守住半血线", "光矢先压住俯冲，命中后我方还在半血以上。潮歌回响随后克火并治疗，隼王吃不到猎杀加攻。"],
    [14, 26, "h13", "glass1", "mirror0", "mirror1", "两次绕过镜面", "折羽先穿碎镜，还能破阵。踏月回身接在风牌后也穿盾。两面镜子都没机会反伤。"],
    [20, 20, "h33", "glass2", "knight1", "mirror1", "留盾给裁决", "镜阵挡下裁决并反击。落樱刺正好克月，还能避开镜中人。反过来出，反伤的就会是对面。"],
    [16, 26, "h11", "h35", "mirror2", "mirror1", "谁先拉弓", "逆弦本来就穿盾，先用听风引弦准备下一拍。千樱吹雪等镜中人带盾出现再打，风枪的破阵才值钱。"],
    [20, 24, "h15", "h31", "mirror1", "mirror0", "先吃一点反伤", "迎风架枪先承受一次反击，换来蓄势。弦月穿心接着穿盾并触发爆发，第二拍把损失拿回来。"],
    [20, 20, "h13", "glass1", "mirror5", "dragon2", "打碎倒影", "镜灵会放大每次格挡的反伤。折羽先破蚀月，再接月牌穿过余盾，星火也被月克制。"],
    [20, 22, "oath0", "oath1", "knight0", "knight2", "新开的圣誓", "让壁垒先挡圣铠。斩誓接住 3 点蓄势，触发爆发并穿盾。昼光格挡不到伤害，也就没法反击。"],
    [20, 20, "h35", "h22", "kite2", "knight1", "接住蓄势的裁决", "千樱吹雪趁盘旋带盾先破阵。珍珠水幕留着接裁决，水克光，回潮还能补回受伤的生命。"],
    [20, 18, "h32", "h21", "knight0", "knight3", "看牌面再破阵", "让听潮先克光、蓄势。惊铃接着克风。它看的是对手这一张牌上有没有盾，之前积下的盾不算。"],
    [20, 16, "h31", "h23", "knight4", "dragon4", "读出残阳", "白浪先克制残阳，牌面没有盾，避开破阵。再用迎风架枪克水，接上风连携，跟上衔潮的回复。"],
    [20, 24, "h21", "h35", "knight5", "knight0", "圣骑的奇数拍", "第三拍听潮先克光、蓄势。千樱吹雪留到圣铠，直接穿过两拍积下的盾，破阵看的是圣铠牌面。"],
    [26, 26, "nova0", "nova1", "dragon0", "dragon2", "双星接力", "星轨先克月、留下 4 点蓄势。赤曜接风得火连携，还能触发 5 点爆发。赤曜自己留下的蓄势要下一拍才能用。"],
    [24, 24, "oath1", "oath0", "dragon1", "dragon2", "借龙焰点剑", "壁垒先克风。斩誓接着克火，吃到蓄势和爆发，抢在对方的星火之前备好这一击。"],
    [24, 26, "nova2", "h33", "dragon3", "dragon4", "穿过古鳞", "落樱刺先绕过古鳞的反伤。彗尾切月克水，再趁对方有伤发动追击，压过衔潮的回复。"],
    [20, 22, "h35", "h23", "mirror1", "dragon0", "双生龙的獠牙", "千樱吹雪先穿镜，打出破阵。白浪放在龙牙这一拍，回潮在受伤前生效，能挺过最后一次穿盾。"],
    [20, 20, "h25", "nova0", "dragon5", "dragon2", "坠星之后", "星轨先克月，吃下葬星后还活着。古龙切火会额外加攻，用潮歌回响克火、回血，再把先前的蓄势打出去。"]
  ];
  function createSparring(cards2, stages, play) {
    return function open(id) {
      const topic = lessons[id - 1], stage = stages[id - 1];
      if (!Number.isInteger(id) || !topic || !stage || stage.id !== id) return null;
      const [hp, enemyHP, m1, m2, e1, e2, title, why] = topic;
      const a = cards2[m1], b = cards2[m2], x = stage.cards.find((c) => c.id === e1), y = stage.cards.find((c) => c.id === e2);
      if (!a || !b || !x || !y) return null;
      const hand = [a, b], foes = [x, y];
      function state(life, last, t) {
        return {
          hp: t?.hp ?? life,
          maxHp: HEALTH,
          shield: t?.shield ?? 0,
          charge: t?.charge ?? 0,
          last,
          ...id >= 4 ? { energy: t?.energy ?? 0 } : {}
        };
      }
      function probe(i) {
        const run = [];
        let player = state(hp, ""), enemy = state(enemyHP, "");
        for (const [step, intent] of foes.entries()) {
          const move = hand[step === 0 ? i : 1 - i];
          const o = play({ round: 1, turn: 3 + step, stageId: id, hand: [move], intent, player, enemy, index: 0, boost: false }, 0);
          if (!o || !!o.winner !== (step === 1)) return null;
          run.push({ ...o, move, intent });
          player = state(hp, move.element, o.player);
          enemy = state(enemyHP, intent.element, o.enemy);
        }
        return { p: player.hp, e: enemy.hp, win: run[1].winner === "player", beats: [run[0], run[1]] };
      }
      const one = probe(0), two = probe(1);
      if (!one || !two || one.win === two.win) return null;
      return { topic: title, why, stage, hand, foes, hp, enemyHP, routes: [one, two] };
    };
  }

  // engine/backplay.ts
  function copy4(value, lock = true) {
    if (value === null || typeof value !== "object") return value;
    const data = Array.isArray(value) ? value.map((item) => copy4(item, lock)) : Object.fromEntries(Object.entries(value).map(([key2, item]) => [key2, copy4(item, lock)]));
    return lock ? Object.freeze(data) : data;
  }
  function command(value) {
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    const { type, index, boost } = value;
    if (boost !== void 0 && (type !== "play" || typeof boost !== "boolean")) return null;
    if (type === "pass" || type === "next") return { type };
    if (typeof index !== "number" || !Number.isInteger(index) || index < 0) return null;
    if (type === "swap") return { type, index };
    return type === "play" ? { type, index, boost: boost === true } : null;
  }
  function createBackplay(engine) {
    let source = null;
    let settled = false;
    let serial = 0;
    const tape = [];
    let branch = null;
    function clear() {
      source = null;
      settled = false;
      tape.length = 0;
      branch = null;
    }
    function play(b, request) {
      if (source !== b) clear();
      if (!b || b.closed || b.phase === "done" || b.light !== void 0 || b.tier !== void 0 || !(b.version === 1 || b.version === 2 || b.version === 3) || (b.version === 3 ? b.master !== true : b.master !== void 0)) return [];
      const cmd = command(request);
      if (!cmd) return [];
      const before = b.phase === "play" && cmd.type !== "next" ? copy4(b) : null;
      const events = engine.act(b, cmd);
      if (!events.length) return events;
      source = b;
      if (before && cmd.type !== "next") {
        const { round, turn, hand, intent } = engine.view(before);
        const card2 = "index" in cmd ? hand[cmd.index] : null;
        if (intent && card2 !== void 0) {
          const point = copy4({
            id: ++serial,
            round,
            turn,
            type: cmd.type,
            card: card2,
            intent,
            boost: cmd.type === "play" && !!cmd.boost
          });
          tape.push({ point, position: before });
        }
      }
      settled = events.some((e) => e.type === "done");
      return events;
    }
    function list() {
      return settled ? tape.map((entry) => entry.point) : [];
    }
    function handle(key2) {
      const current = () => branch?.key === key2 ? branch : null;
      function issue(request) {
        const line = current();
        if (!line || line.position.phase === "done") return [];
        const cmd = command(request);
        if (!cmd) return [];
        const trial = copy4(line.position, false);
        const events = engine.act(trial, cmd);
        if (!events.length) return [];
        line.history.push(line.position);
        line.position = trial;
        return copy4(events);
      }
      function undo() {
        const line = current();
        const previous = line?.history.pop();
        if (!line || !previous) return false;
        line.position = previous;
        return true;
      }
      return Object.freeze({
        view() {
          const line = current();
          return line ? copy4(engine.view(line.position)) : null;
        },
        deck() {
          const b = current()?.position;
          return b ? copy4({ used: b.player.used, ...b.tactics ? { tactics: b.tactics } : {} }) : null;
        },
        hint() {
          const line = current();
          return line ? copy4(engine.hint(line.position)) : null;
        },
        preview(index, boost = false) {
          const line = current();
          return line ? copy4(engine.preview(line.position, index, boost)) : null;
        },
        review() {
          const line = current();
          return line ? copy4(engine.review(line.position)) : [];
        },
        issue,
        release() {
          if (current()) branch = null;
        },
        canUndo: () => !!current()?.history.length,
        undo
      });
    }
    function open(id) {
      const entry = settled && tape.find((row) => row.point.id === id);
      if (!entry) return null;
      branch = { key: /* @__PURE__ */ Symbol(), position: entry.position, history: [] };
      return handle(branch.key);
    }
    return Object.freeze({ play, list, open, clear });
  }

  // engine/expedition.js
  (() => {
    "use strict";
    const strong = { 水: ["火", "光"], 火: ["光", "风"], 光: ["风", "月"], 风: ["月", "水"], 月: ["水", "火"] };
    const chains = {
      水: "回潮 · 治疗+3",
      火: "燎原 · 攻+3",
      光: "辉铠 · 盾+3",
      风: "掠阵 · 攻+2，蓄势+1",
      月: "映月 · 攻+2并穿盾"
    };
    const link = (prev, next) => prev && next !== prev && chains[next] || "";
    const rules2 = [
      "双方同时出牌，先赢两局取胜。每局四拍，任一方生命归零就提前结算。",
      "局末比较剩余生命，再比护盾。两者都相同则你赢。新一局重置生命、护盾、蓄势与上张元素。",
      "敌方先亮牌。水克火、光，火克光、风，光克风、月，风克月、水，月克水、火。克制的一方攻击 +3。",
      "前后两张牌元素不同即连携。接火加 3 攻，接光加 3 盾，接水治疗 3，接风加 2 攻和 1 蓄势，接月加 2 攻并穿盾。",
      "先治疗和加盾，再同时攻击。护盾留到局末。穿盾直接扣生命，反伤只回敬本拍挡住的伤害。",
      "蓄势提升下一拍攻击，仅生效一次。追击针对已受伤的目标，爆发需要上拍留下蓄势。",
      "起手六张，拍间不补牌。每局可换一次牌，所选牌放到牌堆底，再抽一张，敌方意图不变。",
      "让局立即送对方一胜。双方保留余牌，下局各补三张，最多持有六张。对方已赢一局时，让局即落败。",
      "两名伙伴合计每升两级，每局入场多 1 盾，最多 2 盾。"
    ];
    const variant2 = (id, key2) => skillKey(key2) && special[id]?.[key2];
    function heroCards(id, snapshot) {
      const plain = heroes[id]?.cards || [];
      const substitute = variant2(id, snapshot?.tactics?.[id]);
      if (!substitute) return plain;
      const result = plain.slice();
      result[slot2] = substitute;
      return result;
    }
    function tactics(st, id) {
      if (!Number.isInteger(id) || !special[id]) return null;
      const p = st.campaign || {}, base = heroes[id].cards[slot2];
      const echo = echoOpen(st, id);
      const vow = p.cleared >= 15 || st.bonds?.[id] >= 12;
      const options = [
        { id: "base", name: "原技", card: base, unlocked: true, requirement: "默认可用" },
        {
          id: "echo",
          name: "回忆",
          card: special[id].echo,
          unlocked: echo,
          requirement: "收录她的任一私笺、夜游或主线结局，或通关 1-5"
        },
        { id: "vow", name: "誓约", card: special[id].vow, unlocked: vow, requirement: "她的好感达到 12，或通关 3-5" }
      ];
      for (const k of ["arc", "bay"]) if (readHome(st, id, k)) options.push({
        id: k,
        name: k === "arc" ? "追潮" : "归灯",
        card: special[id][k],
        unlocked: true,
        requirement: "归航邀约"
      });
      for (const option of options) option.earned = Array.isArray(p.earned) && p.earned.includes(option.card.id);
      const selected = options.find((o) => o.unlocked && o.id === p.tactics?.[id])?.id || "base";
      return { slot: slot2, base, selected, options };
    }
    function equip(st, id, key2) {
      const p = st.campaign;
      if (!p || p.battle || !Array.isArray(st.pool?.owned) || !st.pool.owned.includes(id) || !tactics(st, id)?.options.some((o) => o.id === key2 && o.unlocked))
        return false;
      if (key2 === "base") {
        delete p.tactics?.[id];
        if (p.tactics && !Object.keys(p.tactics).length) delete p.tactics;
      } else (p.tactics ??= {})[id] = key2;
      return true;
    }
    function collected(st, item, ending) {
      const entry = st?.endings?.[ending];
      return entry?.id === item.hero && entry.venue === item.id && (entry.last === void 0 || entry.last === ending);
    }
    function knownEnding(st, item) {
      return item.ends.find((n) => collected(st, item, n));
    }
    function deckCards(deck2, snapshot) {
      if (snapshot?.version === 5 && snapshot.tier === "draft" || snapshot?.stage?.tier === "draft") {
        const chosen = snapshot.selection?.player;
        return Array.isArray(chosen) && chosen.length === 4 ? chosen.map((id) => cards[id]).filter(Boolean) : [];
      }
      const plain = weaveCards(deckBy[deck2?.id ?? deck2], snapshot, cards);
      const replacement = relicOf(snapshot?.relic)?.card || reserveCard(snapshot?.reserve) || snapshot?.duet && teamDuet(snapshot.team) === snapshot.duet && cards["pair" + snapshot.duet];
      if (!replacement || !plain.length || replacement.hero && snapshot.team?.includes(replacement.hero)) return plain;
      const list = plain.slice();
      list[slot2] = replacement;
      return list;
    }
    function relics(st, deck2 = st?.campaign?.deck || "dawn") {
      const base = deckCards(deck2)[slot2] || deckBy.dawn.cards[slot2];
      const options = [
        {
          id: 0,
          name: "原组牌",
          hero: 0,
          place: "",
          skill: "",
          story: "",
          requirement: "",
          unlocked: true,
          current: false,
          card: base
        }
      ];
      for (const item of keepsakes) {
        const { ends, stories, ...entry } = item;
        const active = st?.moves?.[item.hero];
        const known = knownEnding(st, item);
        const current2 = ends.includes(active) && collected(st, item, active);
        const story = stories[current2 ? active : known] || "";
        options.push({ ...entry, story, unlocked: !!known, current: current2 });
      }
      const selected = options.find((o) => o.unlocked && o.id === st?.campaign?.relic)?.id || 0;
      return { slot: slot2, base, selected, options };
    }
    function equipRelic(st, id) {
      const p = st?.campaign;
      const item = relicOf(id);
      if (!p || typeof p !== "object" || Array.isArray(p) || p.battle || id !== 0 && (!item || !knownEnding(st, item)))
        return false;
      delete p.reserve;
      delete p.duet;
      if (id) p.relic = id;
      else delete p.relic;
      return true;
    }
    const support = { 4: cards.h44, 5: cards.h54, 6: cards.h62, 7: cards.h74, 8: cards.h84 };
    const reserveCard = (id) => Number.isInteger(id) && support[id] || null;
    function reserveStatus(st, id, team) {
      const owned = Array.isArray(st?.pool?.owned) && st.pool.owned.includes(id);
      const trained = st?.trained?.[id] === 1 || st?.trained?.[id] === true;
      const value = (n) => Number.isSafeInteger(n) && n >= 0 ? n : 0;
      const level = 1 + Math.floor((value(st?.xp?.[id]) + value(st?.pool?.copies?.[id]) * 30) / 100);
      const unlocked2 = owned && integer5(st?.campaign?.cleared, 5, stages.length) && (trained || level >= 2);
      const active = Array.isArray(team) && team.includes(id);
      const available3 = unlocked2 && !active && validTeam(team, st.pool.owned);
      return { owned, trained, level, unlocked: unlocked2, active, available: available3 };
    }
    function canReserve(st, id, team = st?.campaign?.team) {
      return !!reserveCard(id) && reserveStatus(st, id, team).available;
    }
    function reserves(st, deck2 = st?.campaign?.deck || "dawn") {
      const p = st?.campaign;
      const base = deckCards(deck2)[slot2] || deckBy.dawn.cards[slot2];
      const options = [
        {
          id: 0,
          name: "原组牌",
          hero: 0,
          card: base,
          requirement: "",
          owned: true,
          trained: false,
          level: 1,
          unlocked: true,
          active: false,
          available: true
        }
      ];
      for (const card2 of Object.values(support)) {
        const id = card2.hero;
        const state = reserveStatus(st, id, p?.team);
        const requirement = "已结契并通关 1-5，武器试炼首胜或达到 2 级";
        options.push({ id, name: heroes[id].name, hero: id, card: card2, requirement, ...state });
      }
      const selected = options.find((o) => o.available && o.id === p?.reserve)?.id || 0;
      return { slot: slot2, base, selected, options };
    }
    function equipReserve(st, id) {
      const p = st?.campaign;
      if (!p || typeof p !== "object" || Array.isArray(p) || p.battle || id !== 0 && !canReserve(st, id)) return false;
      delete p.relic;
      delete p.duet;
      if (id) p.reserve = id;
      else delete p.reserve;
      return true;
    }
    function validReserve(id, team, cleared, owned, st) {
      return !!reserveCard(id) && integer5(cleared, 5, stages.length) && owned.includes(id) && !team.includes(id) && (st === void 0 || canReserve(st, id, team));
    }
    const sightings = [
      "灯匠指着焦黑的灯芯。那只飞蛾亲了它一下，整条街的光就跟着飞走了。",
      "金色触须探进灯罩，卷起两团火，像在给什么东西引路。",
      "盐粒落在甲板上，像下小雨。蛾群从海上飞来，翅膀夹缝里露出一角旧信纸。",
      "灯塔的门闩已经烧穿。一只赤尾蛾倒挂在门后，每有脚步经过就敲一下铜铃。",
      "成千上万盏灯火在蛾后翅下摇曳。你看到她怀里藏着一枚缺了角的红色封蜡。",
      "潮水没过鞋面，一颗珍珠滚到脚边。靠近耳边，能听见两个人在互相道晚安。",
      "贝壳每次合拢，水面就落下一层霜。霜上冻住了半截写给星港的地址。",
      "螺口卡着一段红绳。你伸手去取，两排细牙猛地咬住了手套。",
      "那首歌唱得分毫不差，唯独到了换气的地方，雾里的歌者从没有停过。",
      "海湾深处，蚌母在一遍遍练习最后一句。她也在等那个应该回信的人。",
      "幼隼把信封衔到崖边。看你靠近，它便又往悬崖外挪了一小步。",
      "一排爪痕截断了石阶。风从山顶吹来，所有的鸟影却都静止不动。",
      "长隼足上系着串送信铃。铃舌上密密刻着日期，最后一笔停在百年前。",
      "一只金雕盘踞在废驿站的房梁上。它的巢，竟是用几百封退信搭成的。",
      "隼王翅下压着一张星港旧地图。钟楼的位置被啄穿了，纸背透出一丝月光。",
      "每过一秒，铜镜里的倒影就老一岁。你移开眼，听见有人从钟顶倒数。",
      "摆偶的右手拿着邮戳。它一遍又一遍，把同一个日期盖在空气里。",
      "钟匠把自己的脸换成了表盘。两根指针同时指向你手里的封蜡。",
      "镜面里有人向你伸手邀舞。那只手握着一把细刃，步子却和你一模一样。",
      "镜灵举起一封完好的契约信。你一伸手，镜里的队友竟也转过身来拦你。",
      "穿过镜子时，第一片碎瓷擦过你的衣袖。卫士说，白昼圣庭从来没有夜班。",
      "执旗官把红旗插进石缝。翻卷的旗面上，一枚火印和你手里的封蜡严丝合缝。",
      "城门在日影里一点点合拢。守门人把剑横过来，要你报出收信人的名字。",
      "断剑离开了石台。剑身映着满城灯火，这座永昼的庭院竟也曾有过夜晚。",
      "圣骑摘下头盔，露出一片星海。胸甲里有一张纸条，写着最后一位送信人的去向。",
      "幼龙一口一颗，把星星从天上摘下来。它说古龙怕黑，等信的人也怕黑。",
      "赤龙在给一捆受潮的信烘火。火势太大，连信封上的名字都快看不清了。",
      "白龙的每一片鳞上都刻着一个名字。只有靠近心口的那一片，始终是空白。",
      "两条龙异口同声地问，要是收信人早就不在了，这封信还应该送到哪里。",
      "古龙把最后一块封蜡按在爪下。信封背面写着，致百年后，依然为我点灯的人。"
    ];
    const endings = [
      "蛾后松开翅膀，七座灯塔依次点亮。半枚封蜡留在你掌心，带着海盐的味道。",
      "璃歌替蚌母唱完最后一句。潮水退去，空贝壳里只留着一根指向山顶的金羽。",
      "山风卷起地图。远处的钟楼倒走了整整一圈，金羽从指间飞向钟轮。",
      "最后一面镜子碎了。光从裂缝里落下来，一条白石长路直通圣庭。",
      "空盔甲低头行礼。它守了一百年的路，今晚终于有人走到了尽头。",
      "你在收信人一栏写下「星港的每一盏灯」。古龙合上眼，伙伴们陪你拆开了信。里面只写了两个字——到家。"
    ];
    const stages = encounters.map(([name, style, , , tip, rule = ""], i) => {
      const id = i + 1, ch = chapters[Math.floor(i / 5)], boss = id % 5 === 0;
      const list = enemyRecipe(id).map((key2) => cards[key2]);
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
        ending: boss ? endings[ch.id - 1] : "",
        cards: list
      };
    });
    const masters = legends.map(({ id, title, field, tip }) => {
      const s = stages[id - 1];
      const list = enemyRecipe(id, true).map((key2) => cards[key2]);
      return {
        ...s,
        master: true,
        title,
        field,
        tip,
        rule: s.rule + "。" + field,
        cards: list,
        elements: [...new Set(list.map((c) => c.element))]
      };
    });
    const masterStage = (id) => masters.find((s) => s.id === id) || null;
    const patrol = stages.map((s) => {
      const veteran = masterStage(s.chapter * 5).cards;
      const keep = s.boss ? 0 : s.id % 5 === 4 ? 2 : 7;
      const list = keep ? veteran.slice(0, 14 - keep).concat(s.cards.slice(-keep)) : veteran;
      return {
        ...s,
        cards: list,
        elements: [...new Set(list.map((c) => c.element))],
        tip: "每更只打一局，最多四拍。灯规对双方生效，可换牌一次。"
      };
    });
    const stageFor = (b) => b.version === 5 ? rival.stage(b.stageId, b.tier, b.selection) : b.light ? { ...patrol[b.stageId - 1], light: b.light.slice() } : b.version === 3 ? masterStage(b.stageId) : stages[b.stageId - 1];
    function prepare(me, them, move, other, turn, boss, detail, spend, field) {
      const tags = detail ? [] : null;
      let attack = move.attack + me.charge, shield = me.shield + move.shield, heal = move.heal;
      let charge = move.charge || 0, reflect = move.reflect || 0, pierce = !!move.pierce;
      const chain = me.last && me.last !== move.element;
      if (me.charge) tags?.push("蓄势 +" + me.charge);
      if (strong[move.element].includes(other.element)) {
        attack += 3;
        tags?.push("克制 +3");
      }
      if (chain) {
        tags?.push(link(me.last, move.element));
        switch (move.element) {
          case "水":
            heal += 3;
            break;
          case "火":
            attack += 3;
            break;
          case "光":
            shield += 3;
            break;
          case "风":
            attack += 2;
            charge++;
            break;
          case "月":
            attack += 2;
            pierce = true;
            break;
        }
      }
      const harmony = move.pair && duetEffect(move.pair, me.last);
      if (harmony) {
        attack += harmony.attack || 0;
        shield += harmony.shield || 0;
        heal += harmony.heal || 0;
        charge += harmony.charge || 0;
        reflect += harmony.reflect || 0;
        pierce ||= !!harmony.pierce;
        if (detail) tags.unshift("合奏 · 前" + me.last + " " + bonusName(harmony));
      }
      if (move.hunt && them.hp < them.maxHp) {
        attack += move.hunt;
        tags?.push("追击 +" + move.hunt);
      }
      if (move.burst && me.charge) {
        attack += move.burst;
        tags?.push("爆发 +" + move.burst);
      }
      if (move.finish && turn === TURNS) {
        attack += move.finish;
        tags?.push("终击 +" + move.finish);
      }
      if (move.riposte && other.shield) {
        attack += move.riposte;
        tags?.push("破阵 +" + move.riposte);
      }
      if (boss === 5 && turn === 3) {
        attack += 3;
        tags?.push("焚灯 +3");
      } else if (boss === 10 && turn >= 3) {
        heal += 2;
        tags?.push("溺歌 恢复2");
      } else if (boss === 15 && them.hp <= 13) {
        attack += 3;
        tags?.push("猎杀 +3");
      } else if (boss === 20) {
        reflect += 2;
      } else if (boss === 25 && turn % 2) {
        shield += 2;
        tags?.push("圣铠 盾+2");
      } else if (boss === 30 && chain) {
        attack += 2;
        tags?.push("噬星 +2");
      }
      if (move.pierce && !(chain && move.element === "月")) tags?.push("穿盾");
      const reduced = spend && strong[other.element].includes(move.element);
      if (spend) {
        const boost = energy.effect(move.element, reduced);
        if (detail) tags.push((reduced ? "强化受克 · " : "星能 · ") + boost.label);
        attack += boost.attack || 0;
        charge += boost.charge || 0;
        shield += boost.shield || 0;
        reflect += boost.reflect || 0;
        pierce ||= !!boost.pierce;
        if (boost.heal) {
          if (move.venue !== 32 && field !== 10) {
            const extra = Math.max(0, boost.heal - Math.max(0, me.maxHp - me.hp - heal));
            shield += extra;
            if (extra) tags?.push("转盾 +" + extra);
          }
          heal += boost.heal;
        }
      }
      if (move.venue === 32 || field === 10) {
        const extra = Math.max(0, me.hp + heal - me.maxHp);
        shield += extra;
        if (extra) tags?.push((field === 10 ? "满潮 盾+" : "和声 盾+") + extra);
      }
      heal = Math.min(me.maxHp - me.hp, heal);
      const outcome2 = {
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
        tags
      };
      if (me.energy !== void 0) {
        outcome2.energy = energy.after(me.energy, spend, !!chain);
        if (detail) {
          outcome2.spent = spend;
          outcome2.power = spend ? reduced ? 1 : 2 : 0;
        }
      }
      return outcome2;
    }
    function fieldEffect(id, s, other, move, reply, a) {
      if (id === 5 && s.charge && !a.pierce) {
        a.pierce = true;
        a.tags?.push("引火 穿盾");
      } else if (id === 15 && a.charge && s.last && s.last !== move.element) {
        a.shield += a.charge;
        a.tags?.push("借风 盾+" + a.charge);
      } else if (id === 25 && reply.shield && a.pierce && reply.venue !== 38) {
        a.pierce = false;
        a.tags?.push("守誓 阻止穿盾");
      } else if (id === 30 && other.last === move.element) {
        a.energy = energy.max;
        a.tags?.push("回环 星能回满");
      }
    }
    function visibleSide({ hp, maxHp, shield, charge, last, energy: power }, card2, spend) {
      const harmony = card2.pair && duetEffect(card2.pair, last);
      return {
        hp,
        maxHp,
        shield,
        charge,
        last,
        energy: power,
        card: card2,
        spend,
        ...spend ? { boost: [energy.effect(card2.element, false), energy.effect(card2.element, true)] } : {},
        ...harmony ? { harmony, caption: "合奏 · 前" + last + " " + bonusName(harmony) } : {}
      };
    }
    function resolve(player, enemy, pc, ec, turn, stageId, detail, boost = false, master = false, light2) {
      if (detail && globalThis.StarportRules) {
        const result = globalThis.StarportRules("combat.resolve", {
          stage: stageId,
          turn,
          master,
          margin: !!(master || light2 || rivalId(stageId)),
          lights: light2?.map(lamp),
          player: visibleSide(player, pc, boost && player.energy === energy.max),
          enemy: visibleSide(enemy, ec, enemy.energy === energy.max)
        });
        if (result) return result;
      }
      const field = master ? stageId : 0;
      const p = prepare(player, enemy, pc, ec, turn, 0, detail, boost && player.energy === energy.max, field);
      const e = prepare(enemy, player, ec, pc, turn, stageId, detail, enemy.energy === energy.max, field);
      if (master) {
        fieldEffect(field, player, enemy, pc, ec, p);
        fieldEffect(field, enemy, player, ec, pc, e);
        if (field === 20 && pc.element === ec.element) {
          ;
          [p.shield, e.shield] = [e.shield, p.shield];
          p.tags?.push("易位 得盾" + p.shield);
          e.tags?.push("易位 得盾" + e.shield);
        }
      }
      if (light2) {
        illuminate(light2, player, enemy, pc, ec, p, boost && player.energy === energy.max);
        illuminate(light2, enemy, player, ec, pc, e, enemy.energy === energy.max);
      }
      if (pc.venue === 8 && e.attack >= 10) {
        e.attack -= 5;
        p.tags?.push("同舟 敌攻−5");
      } else if (pc.venue === 13 && turn === 3) {
        const cut = Math.min(5, e.attack);
        e.attack -= cut;
        p.tags?.push("错拍 敌攻−" + cut);
        if (e.charge) p.tags?.push("打断蓄势");
        e.charge = 0;
      } else if (pc.venue === 38 && e.pierce) {
        e.pierce = false;
        p.attack += 5;
        p.tags?.push("识破 攻+5");
        e.tags?.push("穿盾失效");
      }
      if (detail && typeof window !== "undefined" && window.StarBattle?.settle) {
        const resolved = window.StarBattle.settle({
          player: p,
          enemy: e,
          finalBeat: turn === TURNS,
          margin: !!(master || light2 || rivalId(stageId)),
          twin: pc.venue === 18 && strong[pc.element].includes(ec.element)
        });
        if (resolved) return resolved;
      }
      p.blocked = e.pierce ? 0 : Math.min(p.shield, e.attack);
      e.blocked = p.pierce ? 0 : Math.min(e.shield, p.attack);
      p.shield -= p.blocked;
      e.shield -= e.blocked;
      p.reflected = Math.min(p.blocked, p.reflect);
      e.reflected = Math.min(e.blocked, e.reflect);
      if (p.reflected) p.tags?.push("反伤 " + p.reflected);
      if (e.reflected) e.tags?.push("反伤 " + e.reflected);
      p.damage = p.attack - e.blocked + p.reflected;
      e.damage = e.attack - p.blocked + e.reflected;
      if (pc.venue === 18 && strong[pc.element].includes(ec.element)) {
        p.damage += 5;
        p.tags?.push("双星 直伤+5");
      }
      const margin = master || light2 || rivalId(stageId);
      if (margin) {
        p.overkill = Math.max(0, p.damage - e.hp);
        e.overkill = Math.max(0, e.damage - p.hp);
      }
      p.hp = Math.max(0, p.hp - e.damage);
      e.hp = Math.max(0, e.hp - p.damage);
      const over = !p.hp || !e.hp || turn === TURNS;
      const winner = over ? leading(p, e, margin ? { player: p.overkill, enemy: e.overkill } : null) : null;
      return { player: p, enemy: e, winner };
    }
    function initial2() {
      return { cleared: 0, team: [1, 2], deck: "dawn", battle: null, sequence: 0 };
    }
    const validTeam = (team, owned) => Array.isArray(team) && Array.isArray(owned) && team.length === 2 && team[0] !== team[1] && Array.from(team).every((id) => Number.isInteger(id) && heroes[id] && owned.includes(id));
    function recruit(st, seat, id) {
      const p = st?.campaign, owned = st?.pool?.owned;
      if (!p || p.battle || seat !== 0 && seat !== 1 || !validTeam(p.team, owned) || p.team.includes(id)) return false;
      const team = p.team.slice();
      team[seat] = id;
      if (!validTeam(team, owned)) return false;
      p.team = team;
      if (p.reserve === id) delete p.reserve;
      delete p.duet;
      return true;
    }
    const validDeck = (d, cleared) => typeof d === "string" && deckBy[d]?.unlock <= cleared;
    function bonus(team, levels) {
      const lv = (id) => Math.max(1, (typeof levels === "function" ? levels(id) : levels?.[id]) || 1);
      return Math.min(2, Math.floor((lv(team[0]) + lv(team[1]) - 2) / 2));
    }
    function random(b) {
      b.seed = Math.imul(b.seed, 1664525) + 1013904223 >>> 0;
      return b.seed / 4294967296;
    }
    function side(b, list) {
      const pile = list.map((c) => c.id);
      for (let i = pile.length - 1; i > 0; --i) {
        const j = Math.floor(random(b) * (i + 1));
        [pile[i], pile[j]] = [pile[j], pile[i]];
      }
      return { wins: 0, hp: HEALTH, maxHp: HEALTH, charge: 0, shield: 0, last: "", hand: [], pile, used: [] };
    }
    function roster(b) {
      return heroCards(b.team[0], b).concat(heroCards(b.team[1], b), deckCards(b.deck, b));
    }
    function publicSide(s) {
      const { hp, maxHp, shield, charge, last, wins } = s;
      return {
        hp,
        maxHp,
        shield,
        charge,
        last,
        wins,
        handSize: s.hand.length,
        remaining: s.pile.length,
        ...s.energy !== void 0 ? { energy: s.energy } : {}
      };
    }
    function event(b, events, entry) {
      events.push(entry);
      b.log.unshift(entry.text);
    }
    function closeRound(b, winner, reason, events) {
      const verdict2 = globalThis.StarportRules?.("combat.round", { wins: b[winner].wins, single: !!b.light });
      b[winner].wins = verdict2?.wins ?? b[winner].wins + 1;
      b.roundWinner = winner;
      b.reason = reason;
      b.phase = "round";
      b.intent = null;
      const text = (winner === "player" ? "我方" : "敌方") + "拿下第 " + b.round + " 局 · " + reason;
      event(b, events, { type: "round", winner, text });
      if (verdict2?.done ?? (b.light || b[winner].wins === 2)) {
        b.phase = "done";
        b.winner = winner;
        const text2 = (winner === "player" ? "战斗胜利" : "战斗落败") + " · " + b.player.wins + " 比 " + b.enemy.wins;
        event(b, events, { type: "done", winner, text: text2 });
      }
    }
    function drawCount(handSize, remaining, open = false) {
      return globalThis.StarportRules?.("combat.draw", { hand: handSize, remaining, open }) ?? Math.min(remaining, HAND - handSize, open ? HAND : 3);
    }
    function nextRound(b, events) {
      b.round++;
      b.turn = 1;
      b.phase = "play";
      b.roundWinner = null;
      b.reason = "";
      if (b.overkill) delete b.overkill;
      b.swapped = false;
      b.enemySwapped = false;
      for (const s of [b.player, b.enemy]) {
        s.hp = s.maxHp;
        s.shield = s === b.player ? b.bonus : 0;
        s.last = "";
        s.charge = 0;
        s.hand.push(...s.pile.splice(0, drawCount(s.hand.length, s.pile.length, b.round === 1)));
      }
      if (b.round > 1) event(b, events, { type: "next", side: "player", text: "第 " + b.round + " 局 · 留牌再战" });
      plan(b, events);
    }
    function equipDeck(p, id, mix2) {
      if (!p || p.battle || !validDeck(id, p.cleared) || mix2 !== void 0 && !validMix(id, mix2, p.cleared)) return false;
      p.deck = id;
      if (mix2) p.mix = mix2.slice();
      else delete p.mix;
      return true;
    }
    function challenge(st, stageId, levels, seed, master = false) {
      const p = st.campaign;
      return start2(p, stageId, p.team, p.deck, st.pool.owned, seed, levels, st, stageId >= energy.unlock, master);
    }
    function start2(p, stageId, team = p.team, d = p.deck, owned = [1, 2], seed, levels, st, charged = false, master = false) {
      return deal(p, stageId, team, d, owned, seed, levels, st, charged, master);
    }
    function supply(st, stageId, shield, seed, light2, ticketVersion) {
      const p = { ...st.campaign, battle: null };
      if (!validLights(light2) || !integer5(shield, 0, 2) || stageId > p.cleared) return null;
      return deal(p, stageId, p.team, p.deck, st.pool.owned, seed, void 0, st, true, false, { light: light2, shield, ticketVersion });
    }
    function deal(p, stageId, team, d, owned, seed, levels, st, charged, master, mode) {
      const light2 = mode?.light, duel = mode?.rival;
      const item = relicOf(p.relic);
      if (p.battle || !Number.isInteger(stageId) || !duel && (!stages[stageId - 1] || stageId > p.cleared + 1) || typeof master !== "boolean" || master && (!masterStage(stageId) || !integer5(p.cleared, stageId, stages.length)) || !validTeam(team, owned) || !validDeck(d, p.cleared) || d === p.deck && p.mix !== void 0 && !validMix(d, p.mix, p.cleared) || p.relic !== void 0 && (!item || !knownEnding(st, item)) || p.duet !== void 0 && (duel || item || p.reserve !== void 0 || !st || !validDuet(st, p.duet, team)) || p.reserve !== void 0 && (item || !st || !validReserve(p.reserve, team, p.cleared, owned, st)))
        return null;
      const b = {
        version: duel ? 5 : light2 ? 4 : master ? 3 : charged && stageId >= energy.unlock ? 2 : 1,
        ...duel ? { tier: duel.tier } : {},
        ...duel && mode.selection ? { selection: mode.selection } : {},
        ...light2 ? { light: light2.slice() } : {},
        ...mode?.ticketVersion === 2 ? { ticketVersion: 2 } : {},
        ...master ? { master: true } : {},
        stageId,
        team: team.slice(),
        deck: d,
        seed: (seed ?? Math.random() * 4294967296) >>> 0,
        sequence: p.sequence ?? 0,
        startCleared: p.cleared,
        round: 0,
        winner: null,
        bonus: mode?.shield ?? bonus(team, levels),
        log: []
      };
      if (p.tactics) {
        for (const id of team) {
          const key2 = p.tactics[id];
          if (variant2(id, key2) && (!st || tactics(st, id).selected === key2)) (b.tactics ??= {})[id] = key2;
        }
      }
      if (p.mix && p.deck === d) b.mix = p.mix.slice();
      if (item) b.relic = item.id;
      if (p.duet) b.duet = p.duet;
      if (p.reserve !== void 0) b.reserve = p.reserve;
      b.player = side(b, roster(b));
      b.enemy = side(b, stageFor(b).cards);
      if (b.version >= 2) b.player.energy = b.enemy.energy = 0;
      p.team = team.slice();
      if (p.deck !== d) delete p.mix;
      p.deck = d;
      p.battle = b;
      nextRound(b, []);
      return b;
    }
    const asCard = (id) => cards[id];
    function view(b) {
      const { stageId, deck: deck2, turn, round, phase, reason, winner, roundWinner, bonus: bonus2 } = b;
      return {
        stageId,
        stage: stageFor(b),
        ...b.version === 5 && b.selection ? { selection: b.selection } : {},
        ...b.light ? { light: b.light.slice() } : {},
        ...b.master ? { master: true } : {},
        ...b.overkill ? { overkill: { ...b.overkill } } : {},
        team: b.team.slice(),
        deck: deck2,
        ...b.mix ? { mix: b.mix.slice(), startCleared: b.startCleared } : {},
        ...b.relic ? { relic: b.relic } : {},
        ...b.duet ? { duet: b.duet } : {},
        ...b.reserve ? { reserve: b.reserve } : {},
        turn,
        round,
        phase,
        winner,
        roundWinner,
        reason,
        bonus: bonus2,
        maxTurns: TURNS,
        player: publicSide(b.player),
        enemy: publicSide(b.enemy),
        hand: b.player.hand.map(asCard),
        intent: cards[b.intent] || null,
        canSwap: phase === "play" && !b.swapped && b.player.pile.length > 0,
        canPass: phase === "play" && !b.light,
        log: b.log.slice()
      };
    }
    function preview(b, index, boost = false) {
      if (b.phase !== "play" || !Number.isInteger(index) || !b.player.hand[index]) return null;
      if (typeof boost !== "boolean" || boost && b.player.energy !== energy.max) return null;
      return resolve(b.player, b.enemy, cards[b.player.hand[index]], cards[b.intent], b.turn, b.stageId, true, boost, b.master, b.light);
    }
    function swap(s, index) {
      s.pile.push(s.hand[index]);
      s.hand[index] = s.pile.shift();
    }
    function apply(s, move, outcome2) {
      s.hand.splice(s.hand.indexOf(move.id), 1);
      s.used.push(move.id);
      s.last = move.element;
      s.hp = outcome2.hp;
      if (s.energy !== void 0) s.energy = outcome2.energy;
      s.charge = outcome2.charge;
      s.shield = outcome2.shield;
    }
    function act(b, action) {
      const events = [];
      const { type, index } = action || {};
      if (action?.boost !== void 0 && (type !== "play" || typeof action.boost !== "boolean" || action.boost && b.player.energy !== energy.max)) return events;
      if (b.phase === "round" && type === "next") {
        nextRound(b, events);
        return events;
      }
      if (b.phase !== "play") return events;
      if (type === "pass") {
        if (b.light) return events;
        event(b, events, { type, side: "player", text: "我方保留手牌，让出本局" });
        closeRound(b, "enemy", "我方让局", events);
      } else if (Number.isInteger(index) && b.player.hand[index]) {
        if (type === "swap" && !b.swapped && b.player.pile.length) {
          b.swapped = true;
          const from = cards[b.player.hand[index]];
          swap(b.player, index);
          const to = cards[b.player.hand[index]];
          event(b, events, { type, side: "player", from, to, text: "换下" + from.name + "，抽到" + to.name });
        } else if (type === "play") {
          const result = preview(b, index, action.boost);
          const player = cards[b.player.hand[index]], enemy = cards[b.intent];
          remember(b, !!action.boost);
          apply(b.player, player, result.player);
          apply(b.enemy, enemy, result.enemy);
          const text = b.round + " 局 " + b.turn + " 拍　" + (result.player.spent ? "✦" : "") + player.name + " 伤" + result.player.damage + " · " + (result.enemy.spent ? "✦" : "") + enemy.name + " 伤" + result.enemy.damage;
          event(b, events, { type: "clash", player, enemy, preview: result, text });
          if (result.winner) {
            if (result.player.overkill !== void 0 && !b.player.hp && !b.enemy.hp)
              b.overkill = { player: result.player.overkill, enemy: result.enemy.overkill };
            closeRound(b, result.winner, verdict(b.player, b.enemy, b.overkill), events);
          } else {
            b.turn++;
            plan(b, events);
          }
        }
      }
      return events;
    }
    const current = (p, b) => !b.closed && (b.sequence ?? 0) === (p.sequence ?? 0) && (b.startCleared === void 0 || b.startCleared === p.cleared);
    function finish(p) {
      const b = p.battle;
      if (b?.phase !== "done" || b.version >= 4 || !current(p, b)) return null;
      const stageId = b.stageId, stage = stages[stageId - 1], win = b.winner === "player";
      const clear = globalThis.StarportRules?.("journey.clear", { win, stage: stageId, cleared: p.cleared, boss: !!stage.boss, tickets: stage.tickets });
      const first = clear?.first ?? (win && stageId === p.cleared + 1);
      const tickets = clear?.tickets ?? (first ? stage.tickets : win && stage.boss ? 1 : 0);
      const unlocked2 = first ? decks.filter((d) => d.unlock === stageId).map((d) => d.id) : [];
      if (first) p.cleared = stageId;
      const result = { stageId, first, win, tickets, unlocked: unlocked2 };
      if (win && !b.master && !p.seals?.includes(stageId)) {
        const proof = marks.read(stageId, review(b));
        if (proof?.done) {
          ;
          (p.seals ??= []).push(stageId);
          result.seal = stageId;
        }
      }
      if (b.master) {
        result.master = true;
        if (win && !p.trophies?.includes(stageId)) {
          (p.trophies ??= []).push(stageId);
          result.trophy = stageId;
        }
      }
      if (win && b.tactics) {
        const fresh2 = b.player.used.map(asCard).filter((c) => c.kind === "结契" && !p.earned?.includes(c.id));
        if (fresh2.length) {
          result.newTactics = fresh2;
          p.earned = (p.earned || []).concat(fresh2.map((c) => c.id));
        }
      }
      quit(p);
      return result;
    }
    function quit(p) {
      if (!p.battle) return;
      p.battle.closed = true;
      p.sequence = (p.sequence ?? 0) + 1;
      p.battle = null;
    }
    function potential(move) {
      return move.attack + move.shield * 0.78 + move.heal * 0.55 + (move.charge || 0) * 0.65 + (move.reflect || 0) * 0.46 + (move.hunt || 0) * 0.6 + (move.burst || 0) * 0.4 + (move.finish || 0) * 0.35 + (move.riposte || 0) * 0.45 + (move.venue ? 2 : 0) + (move.pierce ? 1 : 0);
    }
    function followUp(move, hand, turn, charge, legacy) {
      if (turn >= TURNS || hand.length < 2) return 0;
      let best = 0;
      const played = hand.indexOf(move);
      for (let i = 0; i < hand.length; i++) {
        const next = hand[i];
        if (legacy ? next === move : i === played) continue;
        const different = move.element !== next.element;
        const value = (different ? 1 : 0) + (charge ? (next.burst || 0) * 0.6 : 0) + (turn === TURNS - 1 ? (next.finish || 0) * 0.35 : 0);
        if (best < value) best = value;
      }
      return best;
    }
    function rate(result, us, them, move, hand, turn, style, isPlayer, single = false, legacy = false) {
      const a = isPlayer ? result.player : result.enemy, b = isPlayer ? result.enemy : result.player;
      const hp = a.hp - b.hp;
      const save = !single && them.wins === 0 ? 0.32 : 0.08;
      const retained = energyValue(a.energy, b.energy, isPlayer);
      let score = hp - potential(move) * save + retained;
      if (result.winner) {
        const won = result.winner === (isPlayer ? "player" : "enemy");
        return (won ? 45 : -45) + hp * 0.07 - potential(move) * 0.35 + (single || (won ? us.wins : them.wins) ? 0 : retained);
      }
      score += (a.shield - b.shield) * 0.53 + (a.charge - b.charge) * 0.78 + followUp(move, hand, turn, a.charge, legacy || us.energy === void 0);
      if (style === "蓄势") score += a.charge * 0.55 + (us.charge && move.burst ? 1 : 0);
      else if (style === "反击") score += a.reflected * 0.65;
      else if (style === "连携" && us.last && us.last !== move.element) score += 1;
      else if (style === "守势") score += (a.blocked + a.shield) * 0.24;
      else if (style === "续航") score += a.heal * 0.48;
      else if (style === "追击") score += them.hp < HEALTH && move.hunt ? 1.8 : a.damage * 0.15;
      else if (style === "强攻") score += a.damage * 0.3;
      return score;
    }
    function chooseAction(advanced, stage, player, enemy, turn, hand, canSwap, rated) {
      return globalThis.StarportRules?.("combat.think", {
        advanced,
        stage: stage.id,
        master: !!stage.master,
        single: !!stage.light,
        turn,
        wins: player.wins,
        deficit: player.hp - enemy.hp,
        swap: canSwap,
        cost: potential(hand[rated.at(-1).index]),
        rated: rated.map(({ index, score, best }) => ({ index, score, best }))
      });
    }
    const { tendencies, masterDecision } = strategy({ cards, strong, energy, resolve, potential, rate, TURNS, chooseAction });
    function decide({ stage, player, enemy, turn, hand, possible: possible2, habits, canSwap }) {
      const rated = hand.map((move, index) => {
        let total2 = 0, weights = 0, worst = Infinity, best = -Infinity;
        for (const reply of possible2) {
          let result = resolve(player, enemy, reply, move, turn, stage.id, false, player.energy === energy.max, stage.master);
          if (stage.boss && player.energy === energy.max && result.winner === "enemy") {
            const plain = resolve(player, enemy, reply, move, turn, stage.id, false, false, stage.master);
            if (plain.winner !== "enemy") result = plain;
          }
          const value = rate(result, enemy, player, move, hand, turn, stage.style, false);
          const w = 1 + (strong[reply.element].includes(move.element) ? habits.counter : 0) + (reply.shield >= 3 ? habits.guard - 0.5 : 0) + (player.last && player.last !== reply.element ? 0.6 : 0) + (player.charge && reply.burst ? 0.8 : 0);
          total2 += value * w;
          weights += w;
          worst = Math.min(worst, value);
          best = Math.max(best, value);
        }
        const risk = stage.id >= 11 && (player.wins > enemy.wins || enemy.hp > player.hp) ? 0.19 : 0.06;
        return { index, score: total2 / weights * (1 - risk) + worst * risk, best };
      });
      rated.sort((a, b) => b.score - a.score);
      const choice = chooseAction(false, stage, player, enemy, turn, hand, canSwap, rated);
      if (choice) return choice;
      const top = rated[0], low = rated[rated.length - 1];
      if (!player.wins && turn >= 3 && stage.id > 2 && enemy.hp < player.hp && (rated.every((c) => c.best < -35) || player.hp - enemy.hp > 10 && top.score < -9)) {
        return { type: "pass" };
      }
      if (canSwap && hand.length >= 2 && stage.id > 2 && (turn >= 3 && top.score < -4 || turn <= 2 && top.score - low.score >= 4 && potential(hand[low.index]) < 9))
        return { type: "swap", index: low.index };
      return { type: "play", index: top.index };
    }
    function plan(b, events) {
      const stage = stageFor(b);
      const possible2 = roster(b).filter((c) => !b.player.used.includes(c.id));
      const habits = tendencies(b.player.used, b.enemy.used);
      const choose = () => (stage.master || stage.light || stage.tier === "crown" || stage.tier === "draft" ? masterDecision : decide)({
        stage,
        turn: b.turn,
        player: publicSide(b.player),
        enemy: publicSide(b.enemy),
        possible: possible2,
        habits,
        hand: b.enemy.hand.map(asCard),
        canSwap: !b.enemySwapped && b.enemy.pile.length > 0,
        legacy: !!b.light && b.ticketVersion !== 2
      });
      let action = choose();
      if (action.type === "swap") {
        b.enemySwapped = true;
        swap(b.enemy, action.index);
        event(b, events, { type: "swap", side: "enemy", text: stage.name + "更换了 1 张牌" });
        action = choose();
      }
      if (action.type === "pass") {
        event(b, events, { type: "pass", side: "enemy", text: stage.name + "保留手牌，让出本局" });
        closeRound(b, "player", "敌方让局", events);
      } else b.intent = b.enemy.hand[action.index];
    }
    function hint(b) {
      if (b.phase === "done") return null;
      if (b.phase === "round") return { type: "next", index: 0, text: "保留余牌，进入下一局" };
      const hand = b.player.hand.map(asCard);
      const choices = hand.map((move2, index2) => {
        const assess = (boost) => {
          const result2 = preview(b, index2, boost);
          return { index: index2, move: move2, result: result2, boost, score: rate(result2, b.player, b.enemy, move2, hand, b.turn, "", true, !!b.light) };
        };
        const normal = assess(false);
        if (b.player.energy !== energy.max) return normal;
        const raised = assess(true);
        return raised.score > normal.score ? raised : normal;
      });
      choices.sort((a, b2) => b2.score - a.score);
      const { index, result, move, score } = choices[0];
      const canSwap = !b.swapped && b.player.pile.length > 0;
      if (!b.light && !b.enemy.wins && choices.every((c) => c.result.winner === "enemy")) {
        const cheap = choices.reduce((a, c) => potential(c.move) < potential(a.move) ? c : a);
        if (canSwap) return { type: "swap", index: cheap.index, text: "换下" + cheap.move.name + "，保留强牌再试一次" };
        const intent2 = cards[b.intent];
        if (hand.length > HAND - 3 || potential(cheap.move) <= potential(intent2) - 1.5)
          return { type: "play", index: cheap.index, ...cheap.boost ? { boost: true } : {}, trade: true, text: "本局难守，留强牌，耗掉敌方「" + intent2.name + "」" };
        return { type: "pass", index, text: "本局难守，建议让局，保留手牌" };
      }
      const ordinary = b.version === 2 || b.version === 1 && b.stageId < energy.unlock && b.startCleared === b.stageId - 1;
      if (score < -5 && canSwap) {
        if (ordinary && b.enemy.wins && choices.every((c) => c.result.winner === "enemy")) {
          const available3 = roster(b).filter((c) => !b.player.used.includes(c.id));
          const frame = { ...view(b), hand: available3 };
          const saves = (i, use2) => rehearse(frame, i, use2).winner !== "enemy";
          const canHold = available3.some((_, i) => saves(i, false) || b.player.energy === energy.max && saves(i, true));
          if (available3.length && !canHold)
            return { type: "play", index, trade: true, text: "换牌也守不住本局，战后可回看战报" };
        }
        const worst = choices[choices.length - 1];
        return { type: "swap", index: worst.index, text: "试着换下" + worst.move.name + "，寻找更好的对策" };
      }
      const behind = ordinary && !b.player.wins && b.enemy.wins === 1;
      const closingMatch = (b.player.wins || b.light) && (b.version === 2 || b.version === 4 && b.ticketVersion === 2 || b.version === 5 && b.tier === "spar");
      if (!result.winner && b.turn === TURNS - 1 && (behind || closingMatch)) {
        const shown = view(b);
        const line = closing({ ...shown, index, boost: choices[0].boost }, shown.stage.cards, b.enemy.used, rehearse);
        if (line && behind) {
          const first = line.boost ? "强化" : b.player.energy === energy.max ? "留能出" : "先出";
          line.text = first + "「" + hand[line.index].name + "」，末拍有牌能扳回本局";
        }
        if (line) return { type: "play", ...line };
      }
      const note = result.winner === "player" ? "拿下本局" : result.player.tags[0] || (move.charge ? "蓄力准备下一拍" : move.shield ? "架盾迎击" : "压低对方生命");
      const use = choices[0].boost;
      const intent = use ? "强化 · " : b.player.energy === energy.max ? "留能 · " : "";
      return { type: "play", index, ...use ? { boost: true } : {}, text: intent + move.name + " · " + note };
    }
    const integer5 = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi;
    function validSide(s, list) {
      return s && integer5(s.wins, 0, 2) && s.maxHp === HEALTH && integer5(s.hp, 0, HEALTH) && integer5(s.shield, 0, 60) && integer5(s.charge, 0, 10) && (s.last === "" || typeof s.last === "string" && Object.hasOwn(strong, s.last)) && [s.hand, s.pile, s.used].every(Array.isArray) && s.hand.length <= HAND && s.hand.length + s.pile.length + s.used.length === list.length && s.hand.concat(s.pile, s.used).every((id) => typeof id === "string" && cards[id]) && s.hand.concat(s.pile, s.used).sort().join("|") === list.map((c) => c.id).sort().join("|");
    }
    function validBattle(b, p, owned, st) {
      if (!b || Object.hasOwn(b, "light") || !(b.version === 1 || b.version === 2 && b.stageId >= energy.unlock || b.version === 3) || (b.version === 3 ? b.master !== true || !masterStage(b.stageId) || b.stageId > p.cleared : Object.hasOwn(b, "master")) || !current(p, b) || !integer5(b.stageId, 1, Math.min(stages.length, p.cleared + 1)) || !integer5(b.turn, 1, TURNS) || !integer5(b.round, 1, 3) || !integer5(b.bonus, 0, 2) || !integer5(b.seed, 0, 4294967295) || !validDeck(b.deck, p.cleared) || !sameMix(p, b) || !validTeam(b.team, owned) || b.relic !== void 0 && !relicOf(b.relic) || b.duet !== p.duet || b.duet !== void 0 && (b.relic !== void 0 || b.reserve !== void 0 || !validDuet(st, b.duet, b.team)) || b.reserve !== void 0 && (b.relic !== void 0 || !validReserve(b.reserve, b.team, p.cleared, owned, st)) || typeof b.swapped !== "boolean" || typeof b.enemySwapped !== "boolean" || typeof b.reason !== "string" || !Array.isArray(b.log) || b.log.length > 28 || b.log.some((v) => typeof v !== "string") || b.tactics !== void 0 && (!b.tactics || typeof b.tactics !== "object" || Array.isArray(b.tactics) || Object.keys(b.tactics).some((id) => !b.team.includes(+id) || !variant2(id, b.tactics[id]))) || !validSide(b.player, roster(b)) || !validSide(b.enemy, stageFor(b).cards) || b.player.used.length !== b.enemy.used.length || b.player.hand.length !== b.enemy.hand.length)
        return false;
      const won = b.player.wins + b.enemy.wins;
      if (b.master && !b.player.hp && !b.enemy.hp) {
        const x = b.overkill;
        if (!x || Array.isArray(x) || Object.keys(x).length !== 2 || !integer5(x.player, 0, 60) || !integer5(x.enemy, 0, 60)) return false;
      } else if (Object.hasOwn(b, "overkill")) return false;
      if (!roundConsistent(b) || !validTrace(b, roster(b).map((c) => c.id), cards)) return false;
      const passed = b.reason.endsWith("让局");
      const played = b.turn - (b.phase === "play" || passed ? 1 : 0);
      for (const side2 of [b.player, b.enemy]) {
        if (b.version >= 2 ? !validEnergy(side2.energy, side2.used.length) : Object.hasOwn(side2, "energy")) return false;
        if (side2.last !== (played ? cards[side2.used[side2.used.length - 1]].element : "")) return false;
      }
      if (b.phase === "play") {
        return !b.reason && b.winner === null && b.roundWinner === null && won === b.round - 1 && b.player.wins < 2 && b.enemy.wins < 2 && b.player.hp > 0 && b.enemy.hp > 0 && b.enemy.hand.includes(b.intent) && b.player.hand.length > TURNS - b.turn && b.enemy.hand.length > TURNS - b.turn;
      }
      if (!["player", "enemy"].includes(b.roundWinner) || !b[b.roundWinner].wins || won !== b.round || b.intent !== null)
        return false;
      return b.phase === "done" ? b.winner === b.roundWinner && b[b.winner].wins === 2 : b.phase === "round" && b.winner === null && b.player.wins < 2 && b.enemy.wins < 2;
    }
    const { review, rehearse } = playback(cards, preview, roster);
    const marks = createMarks(strong, rehearse);
    function reviewDeck(f) {
      if (!f || !f.intent || !Number.isInteger(f.stageId)) return null;
      if (f.tier === "draft" && !Array.isArray(f.selection?.enemy)) return null;
      return stageFor({ ...f, version: f.tier ? 5 : f.master ? 3 : 2 })?.cards;
    }
    function closingReview(frames) {
      const recipe = Array.isArray(frames) && reviewDeck(frames.at(-1));
      return recipe ? lastPair(frames, recipe, rehearse) : null;
    }
    function closeTable(frames, at, index, boost) {
      const recipe = Array.isArray(frames) && reviewDeck(frames[at]);
      return recipe ? replyTable(frames, at, recipe, rehearse, index, boost) : null;
    }
    function normalize(save, owned = [1, 2], st) {
      const p = initial2();
      if (!save) return p;
      if (integer5(save.cleared, 0, stages.length)) p.cleared = save.cleared;
      keepsake.absorb(p, save);
      if (integer5(save.sequence, 0, Number.MAX_SAFE_INTEGER - 1)) p.sequence = save.sequence;
      if (validTeam(save.team, owned)) {
        p.team = save.team.slice();
        if (save.relic === void 0 && validReserve(save.reserve, p.team, p.cleared, owned, st)) p.reserve = save.reserve;
      }
      if (validDeck(save.deck, p.cleared)) {
        p.deck = save.deck;
        if (validMix(save.deck, save.mix, p.cleared)) p.mix = save.mix.slice();
      }
      if (relicOf(save.relic)) p.relic = save.relic;
      if (!p.relic && !p.reserve && validDuet(st, save.duet, p.team)) p.duet = save.duet;
      if (save.tactics && !Array.isArray(save.tactics) && Array.isArray(owned)) {
        for (const id of [1, 2, 3]) {
          const key2 = save.tactics[id];
          if (variant2(id, key2) && owned.includes(id) && (!st || !["arc", "bay"].includes(key2) || readHome(st, id, key2)))
            (p.tactics ??= {})[id] = key2;
        }
      }
      if (Array.isArray(save.earned)) {
        const earned = [...new Set(save.earned.filter((id) => typeof id === "string" && cards[id]?.kind === "结契"))];
        if (earned.length) p.earned = earned;
      }
      if (Array.isArray(save.trophies)) {
        const trophies = [...new Set(save.trophies.filter((id) => isMaster(id) && id <= p.cleared))];
        if (trophies.length) p.trophies = trophies;
        if (trophies.includes(save.trim)) p.trim = save.trim;
      }
      if (validBattle(save.battle, p, owned, st)) {
        p.battle = save.battle;
        if (p.battle.trace && !review(p.battle).length) {
          p.battle = { ...p.battle };
          delete p.battle.trace;
        }
      }
      const existing = Object.keys(save).filter((k) => Object.hasOwn(p, k));
      return Object.assign(Object.fromEntries(existing.map((k) => [k, p[k]])), p);
    }
    function wearTrim(p, id) {
      if (!p || p.battle || id !== 0 && (!isMaster(id) || !Array.isArray(p.trophies) || !p.trophies.includes(id) || !integer5(p.cleared, id, stages.length))) return false;
      if (id) p.trim = id;
      else delete p.trim;
      return true;
    }
    const relay = createRelay({
      patrol,
      supply,
      bonus,
      initial: initial2,
      equipDeck,
      equip,
      equipRelic,
      equipReserve,
      equipDuet,
      heroCards,
      deckCards,
      view,
      act,
      review
    });
    const rival = createRival({
      heroes,
      roster,
      equipDeck,
      equip,
      act,
      validTeam,
      pool: decks.flatMap((d) => d.cards),
      choose: (offer, mine, theirs) => draftIndex(offer, mine, theirs, strong, potential),
      launch(st, foe, seed, selection) {
        const p = st.campaign;
        return deal(p, foe.id, p.team, p.deck, st.pool.owned, seed, void 0, st, true, false, { rival: foe, shield: 0, selection });
      }
    });
    window.Campaign = {
      drawCount,
      keepsake,
      marks,
      relay,
      rival,
      league: createLeague(rival),
      harbor: createHarbor({ resolve, rival, initial: initial2, equipDeck, equip, equipReserve, equipRelic, equipDuet, heroCards, deckCards }),
      formation: createFormation({ initial: initial2, equipDeck, equip, equipReserve, equipRelic, equipDuet, recruit, heroCards, deckCards }),
      sparring: createSparring(cards, stages, rehearse),
      backplay: createBackplay({ view, act, hint, preview, review }),
      encore: createEncore({ initial: initial2, challenge, view, act, preview }),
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
      homeward: createHomeward(cards, rehearse),
      equip,
      heroCards,
      relics,
      equipRelic,
      duets: Object.freeze({
        ids: duetIds.slice(),
        crew: duetCrew,
        team: teamDuet,
        open: duetOpen,
        heard,
        remember: rememberDuet,
        equip: equipDuet,
        arrange: arrangeDuet,
        card: (id) => duetIds.includes(id) ? cards["pair" + id] : null,
        effect(id, last) {
          const x = duetEffect(id, last);
          return x ? bonusName(x) : "";
        }
      }),
      reserves,
      equipReserve,
      reserveCard,
      canReserve,
      deckCards,
      strong,
      link,
      rules: rules2,
      bonus,
      initial: initial2,
      normalize,
      start: start2,
      view,
      act,
      preview,
      hint,
      finish,
      quit
    };
  })();
})();
