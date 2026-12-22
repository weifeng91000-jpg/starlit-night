// 星盘残局。临时远征只在内存里重放，不调用 Campaign.finish 或改动玩家存档。
;(() => {
  'use strict'
  const C = window.Campaign
  const themes = ['灯下辨色', '潮汐攻守', '风起蓄势', '明镜破阵', '舍局留牌', '星夜终式']
  // 关卡、借用搭档、牌组、种子、合法前序、全部获胜路线。1–6 出牌，
  // a–f 换对应位置的牌，- 让局，+ 下一局。第一条胜路用于示范。
  // 胜负始终由引擎决定，这份完整枚举只给提示和悔棋用。
  const seeds = [
    [1, [1, 5], 'cinder', 5322, '-+624+6b43', '3'],
    [3, [1, 2], 'cinder', 112, '142+-+f64', '21 22'],
    [5, [3, 2], 'dawn', 1048, '5112+-+22', 'a12 a13 b22 b23 c33 d43'],
    [6, [2, 6], 'tide', 485, '-+211+3c23', '2'],
    [8, [3, 6], 'glass', 305, '534+-+14', '41 4b1 4c1 b41 c41'],
    [10, [2, 3], 'tide', 335, '4342+5231+1', 'c321'],
    [11, [1, 4], 'cinder', 3190, '153+121+3d', '43 442'],
    [13, [2, 5], 'cinder', 2345, '-+444+5', '543 54a3 54b3 5a43 5b43 a543 b543'],
    [15, [2, 4], 'oath', 3188, '-+1412+2', '1b21 1c31 c121 d131'],
    [16, [6, 8], 'oath', 1242, '-+5343+43b', '21 22'],
    [18, [1, 7], 'tide', 3750, '1333+-+6', '242 243 24a2 24a3 24b3 24c2 2a42 2a43 2b43 2c42 a242 a243 c243 d242'],
    [20, [3, 6], 'glass', 1066, '654+3323+5', 'a111 a112 c322 d422'],
    [21, [3, 6], 'dawn', 2368, '4133+3a31', '-+5131 -+513b1 -+51b31 -+5c131 -+c5131'],
    [
      23,
      [8, 3],
      'dawn',
      830,
      '424a1+522',
      'a-+b2411 a-+d4412 b-+24b21 b-+24c31 b-+2b421 b-+2c431 b-+a1411 b-+c2421 b-+c3421 b-+d2431 b-+d4421 b-+d4422',
    ],
    [25, [2, 7], 'dawn', 12549, '2122+3d3', '3-+c3221 3-+e5231'],
    [
      26,
      [4, 7],
      'wing',
      2749,
      '322+-+3',
      '141 14a1 14b1 14b2 14c1 14c3 1a41 1b41 1b42 1c41 1c43 b141 c141 c142 d141 d143',
    ],
    [29, [1, 2], 'cinder', 1631, '1232+3c311+', 'a1111'],
    [30, [1, 2], 'nova', 1809, '45+52a4-+', '15a13 15b23 15c33 1a513 1b523 1c533 b1513 c1523 d1533'],
  ]
  const tales = [
    [
      '余火未熄',
      '最后一簇火落在旧灯芯上。紫弦只剩一次拉弓的机会。',
      '敌人上张是光，本拍才是火。试算月牌的克制，再看谁有护盾。',
      '踏月回身靠克制与映月打出 9 点穿盾伤害，5 点盾又保住了 4 点生命。追星连珠会让双方归零，敌人却还剩盾。',
    ],
    [
      '两色潮痕',
      '蛾翅上落了一层盐。璃歌发现，拍翅的声音与潮声交替响起。',
      '先留意这张水牌。换元素能攒下下一拍的攻击。',
      '风牌卷云克水，接上上一拍的月还会蓄势。等对方亮火，再接水或月，两种走法都能收尾。',
    ],
    [
      '飞蛾扑灯',
      '焚灯蛾后猛地扑向提灯。绯雪提醒你，牌堆顶还有一声潮响。',
      '首领第三拍加攻。换牌不会让时间前进，先看能否换来克制。',
      '换入听潮，克火又触发回潮，把劣势追成 7 比 7。下一拍可用落樱刺穿过磷粉的光盾。',
    ],
    [
      '潮线一寸',
      '退潮后，两枚贝壳在沙面上只差一指宽。谁能再向前一步？',
      '生命相差一点。先算治疗和盾，再比较双方伤害。',
      '涌泉回复 4 点生命、加 1 点盾，还能克火。最终 10 比 9。较强的白浪少回两点，也没有那一层盾。',
    ],
    [
      '贝齿留痕',
      '绯雪看见海螺内侧的刻痕。下一口会越过盾，直取要害。',
      '穿盾会绕开护盾，保留下来的盾仍计入局末比较。',
      '月蚀之镜挡住含珠并反伤，落樱刺再穿盾。贝齿也穿盾，双方剩余生命都是 2，我方靠 3 比 1 的盾取胜。',
    ],
    [
      '逆流三拍',
      '蚌母的歌声在洞中层层回响。绯雪把枪尖点在第三道水纹上。',
      '对方第三、四拍都会治疗。把能破阵的风牌留到最后一次含珠。',
      '先把白浪换成踏枝，打出后蓄势共 5 点。听潮接力，最后惊铃克水又破阵，6 比 6 的同分归我方。',
    ],
    [
      '引火成弦',
      '紫弦望着盘旋不下的猎隼，把一支箭递向焰姬的掌心。',
      '有一张火牌能压制盘旋，还能给下一箭留下 4 点蓄势。',
      '点燃龙星克风，随后弦月穿心同时获得蓄势、爆发、映月。磷粉再厚，月箭也能穿过。',
    ],
    [
      '双生莲',
      '铃声惊动一池莲花。绛雪按住一朵花苞，等着第二声铃响。',
      '起手要给火牌留蓄势。敌人下一拍会转风，记得兼顾防守。',
      '听潮蓄势，并蒂莲叠加克制、燎原和爆发，再以潮歌回响迎接月井，回到 13 比 13。',
    ],
    [
      '十三之上',
      '隼王在半空等一个破绽。璃歌数着你的心跳，数到十四便停了。',
      '让最后一拍开始时的生命高于 13。写着终击的牌也可以先打。',
      '长夜将尽先克风并加盾，换入听潮对上裁决，留下 14 点生命避开猎杀。最后斩誓爆发，穿过裂羽的盾。',
    ],
    [
      '月井回音',
      '钟摆倒转，镜中的月井向外涌水。瑶光没有拔出最锋利的镜片。',
      '我方已经领先。能把被挡下的伤害还回去，就不必急着穿盾。',
      '满镜面板只有 3 攻，却能克水并回敬 4 点反伤。下一拍保留两种选择，黎明重斩和斩誓都能赢。',
    ],
    [
      '十三层镜',
      '无面钟匠把十三片碎玻璃叠在胸前。夜莺找到了每一层镜子的空隙。',
      '第一拍的穿盾可以来自元素连携。把自带穿盾的牌留给后面。',
      '踏月回身先触发映月，再接弦月穿心和弧光箭。三拍都绕过护盾，敌人纵有 13 点盾也无法反伤。',
    ],
    [
      '以镜照镜',
      '镜灵学会了你的反击。瑶光索性把自己最漂亮的一面镜子也请上场。',
      '先换出能挡住折空并反伤的牌。等敌人再架盾时，用破阵收尾。',
      '镜阵先反伤 5 点，回光接住穿盾的逆弦，最后折羽克月、破阵并穿盾。也能保留惊铃完成反击。',
    ],
    [
      '两张旧票',
      '绯雪在圣庭门口捡到两张船票。给了守卫任何一张，返程就会少一个人。',
      '已经领先一局。看看现在的两张手牌，有没有办法全部带进决胜局。',
      '先让局，保住镜光回旋与惊铃。下局从迎风架枪起手，镜光回旋接蓄势，晨曦之后用惊铃打出破阵。',
    ],
    [
      '换班钟',
      '守门人说，每次换班都能换一枚通行印。艾琳指向马上要走的那个人。',
      '换牌次数随新局重置。先检查这一局还有没有机会挪动牌堆。',
      '先换入圣辉守誓再让局。决胜局还能换到黎明重斩，前一局不换就少了一次调整机会。',
    ],
    [
      '留一盏灯',
      '圣骑伸手索要一盏灯。夜莺看了看脚下，悄悄把自己的影子留在了门前。',
      '现在让局太早。留住两张光牌，想办法消耗掉对方的昼光。',
      '用影袭接昼光，再让出本局。决胜局换入珍珠水幕，依次出珍珠水幕、启明星、白浪和晨曦，17 比 16 险胜。',
    ],
    [
      '逆鳞之下',
      '幼龙把伤口藏进厚厚的鳞甲里。夜莺说，只要它还没痊愈，就有机会。',
      '追击看的是拍初生命。把带盾的追击先用，再留光牌去迎接龙牙。',
      '折返先护身，光矢克月、辉铠加盾。龙牙穿过盾却没能耗掉它，最后只剩 1 点生命也能靠双刃合击反杀。',
    ],
    [
      '双星错位',
      '两头幼龙互换了影子。紫弦看了看箭袋，抽出最锋利的一箭，放回匣底。',
      '接下来要连续四拍。起手需要风，后面靠月水相接。想想哪张牌不必保留。',
      '把弧光箭换成卷云，接听风引弦、珍珠水幕、踏月回身。四次交锋后，对方还有 8 点盾，生命却只剩 2 点。',
    ],
    [
      '长夜的最后一封信',
      '古龙要吞下最后一颗星。你听见两声弓响，海潮在群星下静静等候。',
      '前两张葬星都穿盾。先存盾，等潮来再花。把蓄势留给换入的绝技。',
      '踏月回身、听潮先攒到 8 点盾。换入弦月穿心打破僵局，再接珍珠水幕。生命和盾都打平，也能带着最后一封信回家。',
    ],
  ]
  const boards = seeds.map(([stage, team, deck, seed, prefix, paths], i) => {
    const [title, story, clue, lesson] = tales[i]
    const chapter = C.stages[stage - 1].chapter
    const unlock = (chapter - 1) * 5 + (i % 3) * 2
    return {
      id: i + 1,
      chapter,
      unlock,
      stage,
      team,
      deck,
      seed,
      prefix,
      lines: paths.split(' '),
      title,
      story,
      clue,
      lesson,
    }
  })
  const code = (a) =>
    a.type === 'play' ? String(a.index + 1) : a.type === 'swap' ? 'abcdef'[a.index] : a.type === 'pass' ? '-' : '+'
  const decode = (c) =>
    c === '-'
      ? { type: 'pass' }
      : c === '+'
        ? { type: 'next' }
        : +c
          ? { type: 'play', index: +c - 1 }
          : { type: 'swap', index: 'abcdef'.indexOf(c) }
  const cards = new Map([...Object.values(C.heroes), ...C.decks].flatMap((d) => d.cards).map((c) => [c.id, c]))
  function top(run, count = 1) {
    return run.battle.player.pile.slice(0, count).map((id) => cards.get(id))
  }
  function open(id, cleared) {
    const board = boards[id - 1]
    if (!Number.isInteger(id) || !board || !Number.isInteger(cleared) || cleared < board.unlock) return null
    const { stage, team, deck, seed, prefix } = board
    const p = { ...C.initial(), cleared: C.stages.length }
    const battle = C.start(p, stage, team, deck, team, seed)
    for (const c of prefix) if (!C.act(battle, decode(c)).length) return null
    if (battle.phase !== 'play') return null
    battle.log = []
    return { board, battle, path: '', moves: [] }
  }
  function label(run, action) {
    if (action.type === 'pass') return '让局'
    if (action.type === 'next') return '下一局'
    const card = C.view(run.battle).hand[action.index]
    if (action.type === 'swap') return '换下' + card.name + '，抽到' + top(run)[0].name
    return card.name
  }
  function act(run, action) {
    const b = run.battle
    const v = C.view(b)
    const events = C.act(b, action)
    if (!events.length) return events
    const clash = events.find((e) => e.type === 'clash')
    const name = clash
      ? clash.player.name
      : action.type === 'swap'
        ? events[0].text
        : action.type === 'pass'
          ? '让局'
          : '下一局'
    run.moves.push({ type: action.type, name, round: v.round, turn: v.turn, opponent: v.intent?.name, clash })
    run.path += code(action)
    return events
  }
  function replay(board, path) {
    const run = open(board.id, board.unlock)
    for (const c of path) act(run, decode(c))
    return run
  }
  // 从当前走法回溯到最后一个仍有解的分歧。先保留玩家自己的选择，
  // 即使玩家走的不是示范路线，也只提示此时仍然合法的下一步。
  function guide(run) {
    const { board, path } = run
    let pivot = path.length
    let match
    while (pivot >= 0) {
      match = board.lines.find((line) => line.startsWith(path.slice(0, pivot)))
      if (match) break
      pivot--
    }
    if (!match || !match[pivot]) return null
    const current = pivot === path.length ? run : replay(board, path.slice(0, pivot))
    const action = decode(match[pivot])
    const battle = current.battle
    return {
      pivot,
      action,
      round: battle.round,
      turn: battle.turn,
      name: label(current, action),
      mistake: run.moves[pivot],
    }
  }
  function rewind(run, steps) {
    const path = run.path.replace(/\+$/, '')
    const keep = steps ?? Math.max(0, path.length - 1)
    if (!Number.isInteger(keep) || keep < 0 || keep >= run.path.length) return false
    Object.assign(run, replay(run.board, run.path.slice(0, keep)))
    return true
  }
  const example = (board) => replay(board, board.lines[0]).moves
  window.Puzzles = { themes, boards, open, act, guide, rewind, top, example }
})()
