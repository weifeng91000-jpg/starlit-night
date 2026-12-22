// One entry per outfit. Choices contain an action, a response, a keepsake title
// and a line that can be recalled later in the campaign.
const Wardrobe = (() => {
  const catalog = {
    1: {
      field: {
        name: '星月猎装',
        location: '弦月回廊',
        title: '最后一支箭',
        lead: '今夜的赌注，你来定。',
        scene: '她把弓递到你手里，从背后环住你。箭靶上钉着一张折好的纸条，风将纸角掀开了一点。',
        question: '只剩一支箭。要是射中了，今晚我就听你的。要是没中呢？',
        choices: [
          [
            '松开弓弦，让她来定赌注',
            '箭擦过靶心。她轻轻笑了一声，把弓挂回墙上，牵住你的衣领。',
            '我赌你刚刚是故意的。罚你陪我到天亮。',
            '偏心的一箭',
            '今晚别再故意输给我了。我想看看你赢了，会向我要什么。',
          ],
          [
            '放下弓，直接问她写了什么',
            '你解下纸条。背面是她临摹了许多次的两个字，正面只写了一句。',
            '「约我」。这两个字，我还是想听你亲口说。',
            '箭靶上的字',
            '还记得靶心那张纸条吗？今天换我来约你。',
          ],
        ],
      },
      night: {
        name: '暗夜星纱',
        location: '北塔露台',
        title: '背后的蝴蝶结',
        lead: '薄纱系带松了……过来，贴紧一点帮我拉住。',
        scene: '露台上只剩一盏摇曳的烛火。紫弦背对着你半跪在软垫上，紫发拢到胸前，整片白皙裸背在薄纱下泛着微热的光泽，一截滑落的紫缎带塞进你滚烫的掌心。',
        question: '平时替我拉弓弦手可没这么抖……是指尖碰到我后腰发烫了，还是怕我突然转身扑进你怀里？',
        choices: [
          [
            '俯身在她裸露的肩窝落下一记深吻',
            '她鼻尖溢出一声轻颤的闷哼，猛地回身拽紧你手里的缎带。温软饱满的胸口隔着半透星纱重重贴上你，两人的呼吸在烛光里彻底交缠。',
            '这才叫吻……刚才那一下太轻了，今晚不许停在肩膀上。',
            '烛下的回吻',
            '上次你吻下来时我腿都软了……今晚门锁好了，再往下一寸好不好？',
          ],
          [
            '用紫缎带将两人的手腕缠在一起拉向软榻',
            '缎带绷紧的瞬间，她顺势跌进你怀里，修长滚烫的大腿贴着你的膝侧滑上来，吐息湿热地蹭过你的耳廓。',
            '系紧了就别想解开……等楼下彻底散场，整张软榻都是我们两个人的。',
            '两个人的腕结',
            '腕上还留着昨晚缎带勒出的浅红印子……今天换你被我绑在身边。',
          ],
        ],
      },
      gala: {
        name: '星夜礼赞',
        location: '蔷薇舞厅',
        title: '藏起来的舞卡',
        lead: '我的最后一支舞，已经有人预订了。',
        scene: '舞厅即将打烊。紫弦从手套里抽出一张舞卡，最后一栏被她用指尖压得严严实实。',
        question: '让我看看，你准备怎么从这位神秘客人手里把我抢走？',
        choices: [
          [
            '在她手心签下自己的名字',
            '她摊开手，舞卡上早已写着同一个名字。她仔细对照了几秒，郑重地把手交给你。',
            '还是你写得好看。以后每一张，都得你亲自来签。',
            '两次落款',
            '我的舞卡又空了一行。老规矩，在我手心签字。',
          ],
          [
            '请乐手再留一首慢曲',
            '你把硬币放进琴盒。紫弦笑着扔掉舞卡，把你的手放到腰后，终于肯贴着你起舞。',
            '明天替我转告那位客人，我被人偷走了。',
            '安可曲',
            '昨晚那支曲子，我今天哼了一路。你听出来了吗？',
          ],
        ],
      },
    },
    2: {
      field: {
        name: '碧海祭衣',
        location: '潮汐神殿',
        title: '给一个人的祭典',
        lead: '最后一个愿望，留给我好不好？',
        scene: '潮汐退到第七级石阶。璃歌把法杖倚在柱边，摘下白花，坐在你身旁，赤足轻点水面。',
        question: '今天替那么多人听了愿望。轮到我的时候，你愿意做什么？',
        choices: [
          [
            '把耳朵凑过去，当她的许愿贝',
            '一滴水从她发梢落进你衣领。她在你耳畔说了好久，最后却偷偷咬了一下你的耳朵。',
            '愿望说完了。这一下，是给许愿贝的酬劳。',
            '贝壳的酬劳',
            '今天想再借一次你的耳朵。我有个比上次更贪心的愿望。',
          ],
          [
            '替她收起祭帘，今晚提早关门',
            '最后一道帘子落下来，她像是刚刚学会偷懒，牵着你一路跑出神殿。',
            '跑慢点呀。我可是要跟你私奔一整晚的。',
            '提前落幕',
            '祭帘我已经收好了。今天还带我逃一次吗？',
          ],
        ],
      },
      night: {
        name: '珍珠潮汐',
        location: '月白盐泉',
        title: '第七颗珍珠',
        lead: '泉水把身子都泡软了……下来抱我，站那么远怎么够得着？',
        scene: '夜雾弥漫的私汤里，湿透的白纱紧贴着璃歌起伏惊人的曲线。一串细珠从她腰窝滑落水底，她双臂交叠伏在池沿，水珠顺着锁骨滚进深邃的弧度里。',
        question: '最后那颗珍珠掉进胸口这儿了……是要我捧出来给你，还是你自己伸手进来找？',
        choices: [
          [
            '踏入温热的泉水，从背后环住她湿滑的腰肢',
            '滚烫的泉水漫过胸膛。她浑身轻颤着向后贴紧你，湿漉漉的柔软肌肤毫无保留地摩挲着你的掌心，呼吸烫得泛起粉意。',
            '别松手……水太热了，我浑身没力气，今晚只能挂在你身上。',
            '掌心的潮痕',
            '昨晚在泉水里被你抱过的地方还在发烫……今晚不许隔着纱了。',
          ],
          [
            '抵在池沿欺身靠近，吻去她锁骨与唇角的水珠',
            '水波晃动间，她主动仰起微红的脸颊迎上你的唇，湿软的手臂勾紧你的脖颈，细碎的喘息全融进水雾里。',
            '还不够深……再闭一次眼，这次换我教你祭司私底下是怎么换气的。',
            '另一侧的吻',
            '水汽都遮不住你昨晚看我的眼神……今晚继续未完的那一半吧。',
          ],
        ],
      },
    },
    3: {
      field: {
        name: '九尾灵装',
        location: '千灯鸟居',
        title: '借一条尾巴',
        lead: '想知道狐狸什么时候才肯说真话吗？',
        scene: '一阵夜风吹灭了两盏纸灯。绯雪收起长枪，把一条蓬松的尾巴绕在你们的椅背上。',
        question: '借你一条尾巴挡风。租金是一句真话，还是一个秘密？',
        choices: [
          [
            '告诉她，刚才一直在偷看她',
            '她偏头看你，尾巴尖悄悄滑过你的手背。第二条也绕了过来。',
            '这句我喜欢。再说八句，你今晚就不会冷了。',
            '九尾的租金',
            '今天我数过了，你还欠我八句真话。',
          ],
          [
            '在她掌心写下下次见面的日子',
            '最后一笔刚写完，她就攥住你的指尖。尾巴悄悄将你往她身边推了一点。',
            '这么巧。我偷偷留空的，也刚好是这一天。',
            '掌中的日历',
            '你写在我手心的日子，终于到了。',
          ],
        ],
      },
      night: {
        name: '绯夜薄绢',
        location: '后山月见屋',
        title: '别让铃铛响',
        lead: '门闩已经落下了……今晚天亮前，谁也不许出这间房。',
        scene: '绯雪斜跪在榻榻米上，黑金外褂滑落到肘弯，只剩酒红蕾丝与吊带袜衬着雪白丰腴的身段。她咬着红线一端，另一头系在腰窝那枚随着呼吸轻颤的小金铃上。',
        question: '顺着红线过来解开它，不许让金铃响……赢了，今晚狐狸从耳朵到尾巴尖都随你欺负，敢不敢？',
        choices: [
          [
            '扣住她的细腰按向软褥，用掌心捂住那枚金铃',
            '铃音被闷在你们紧贴的肌肤之间。她眼尾泛红地勾住你的腰，蓬松雪白的大尾巴把纸门严严实实卷上，主动献上湿热的唇。',
            '嘘……被你捂得这么紧，连心跳都要把铃铛震响了……今晚赔你一整夜够不够？',
            '无声的金铃',
            '腰上那枚金铃我还留着……今晚换个更容易响的姿势试试？',
          ],
          [
            '故意拨响金铃，俯身轻咬她泛红敏感的狐耳尖',
            '清脆铃音伴着她陡然拔高的娇喘在屋内荡开。绯雪浑身酥麻地瘫软进你怀里，外褂彻底滑落肩头，双腿缠紧不肯放开。',
            '坏心眼……明明知道耳朵不能咬！犯规的人，今晚要被狐狸榨干才准睡！',
            '犯规的山茶',
            '耳朵一想起你昨晚的呼吸就发软……今晚还要再犯一次规吗？',
          ],
        ],
      },
    },
  }
  function keys(id) {
    return Object.keys(catalog[id] || {})
  }
  function available(st, id, look) {
    if (!Object.hasOwn(catalog[id] || {}, look)) return false
    const crusadeWon = !!(typeof window !== 'undefined' && window.StarCrusade?.loadState?.()?.cleared?.length)
    const won = !!(st.battles?.[1] || crusadeWon)
    return globalThis.StarportRules?.('wardrobe.available', {id, look, won}) ?? (look !== 'gala' || won)
  }
  function current(st, id) {
    return available(st, id, st.outfits[id]) ? st.outfits[id] : 'field'
  }
  const slug = (id, key, i) => [id, key, i].join('-')
  function count(st, id, key) {
    return [0, 1].filter((i) => st.letters[slug(id, key, i)]).length
  }
  // Scene, album and clothing previews share the same crop data. The original
  // card portrait never gets substituted when a costume changes.
  const plates = {
    '1-field': ['moonrise.png', [1254, 1254], [0, 0, 1254, 626], [409, 128]],
    '2-field': ['shores.png', [1254, 1254], [0, 0, 1254, 626], [421, 178]],
    '3-field': ['shores.png', [1254, 1254], [0, 628, 1254, 626], [468, 807]],
    '1-gala': ['moon.png', [1672, 941], [0, 0, 1672, 941], [883, 182]],
    '1-night': ['rendezvous.png', [1672, 941], [2, 0, 553, 941], [286, 148]],
    '2-night': ['rendezvous.png', [1672, 941], [560, 0, 552, 941], [824, 148]],
    '3-night': ['rendezvous.png', [1672, 941], [1117, 0, 553, 941], [1412, 162]],
  }
  function crop(url, [w,h], box, variant) {
    const ratio = box[2] / box[3]
    return `<svg class="look-art ${variant}" style="--ratio:${ratio}" viewBox="${box.join(' ')}" preserveAspectRatio="${variant==='cutin'?'xMidYMid':'xMidYMin'} slice" aria-hidden="true"><image href="${url}" width="${w}" height="${h}" preserveAspectRatio="none"/></svg>`
  }
  function picture(asset, id, look, variant = 'portrait') {
    const [file, size, frame, [cx,cy]] = plates[id+'-'+look]
    let box = frame
    if(variant==='cutin'){
      // The concert and expedition use the eye centre of the equipped art.
      // Stay inside one plate even for the shared three-look night sheet.
      const w=look==='gala'?840:look==='night'?504:606
      const h= Math.round(w*.485)
      box=[Math.min(frame[0]+frame[2]-w,Math.max(frame[0],cx-w*.5)),Math.max(frame[1],cy-h*.455),w,h]
      return crop(asset(file),size,box,variant)
    }
    if(variant==='thumb') {
      const side = look==='gala'?424:look==='night'?340:264
      box = [cx-side/2, Math.max(frame[1],cy-side*.48), side, side]
      // The thumbnail is the whole plate at lower resolution, in the same SVG coordinates.
      return crop(asset('thumb-' + file.replace('.png', '.webp')), size, box, variant)
    } else if (variant==='portrait' && look!=='night') {
      box = look==='gala'?[459,0,841,941]:[Math.min(cx-311, id===1?92:143),frame[1],626,626]
    }
    return crop(asset(file),size,box,variant)
  }
  function scenery(asset, id, look, studio=false) {
    const [, , [x,,w,h], [cx]] = plates[id+'-'+look]
    const env = () => id===2 && look!=='night' || id===3 && look==='field'
      ? `<img src="${asset('harbor.png')}" alt="">`
      : crop(asset('moonrise.png'), [1254,1254], [0,628,1254,626], 'terrace')
    if(studio)return `<div class="stage-env">${env()}</div><div class="velour-haze"></div>`
    const background = look==='night' ? `<div class="velour-glow">${picture(asset,id,look,'wide')}</div>` : `<div class="stage-env">${env()}</div>`
    const framing = `--wide:${w/h};--origin:${(cx-x)*100/w}%`
    return `${background}
      ${look==='field'?`<div class="stage-edge" style="${framing}">${picture(asset,id,look,'wide')}</div>`:''}
      <div class="stage-print" style="${framing}">${picture(asset,id,look,'wide')}</div>
      <div class="velour-haze"></div>`
  }
  const queen = {
    royal: {
      name: '赤龙寝衣',
      location: '绯纱龙榻',
      title: '杯口余温与黑丝',
      lead: '杯口沾着本王的唇印……过来，今晚用嘴接着喝。',
      scene:
        '重重绯纱低垂，暖烛映着焰姬半褪的黑金龙纹缕衣。她斜倚在丝绒软榻上，沾着红酒的指尖勾开你的领口，黑丝蕾丝包裹的修长双腿慢条斯理地缠上你的腰侧。',
      question:
        '龙火把身子烧得有些燥……今晚你是想先尝本王唇边的酒，还是亲手替我解开后背这枚烫手的暗扣？',
      choices: [
        [
          '俯身扣住她的后颈，含住她唇边欲坠的那滴红酒',
          '她喉间溢出一声勾魂的低吟，仰起修长白皙的脖颈任你撬开唇齿夺走酒香，黑丝小腿猛地勾紧你的后腰，将你整个人按进滚烫柔软的怀里。',
          '嘶……这么凶？杯里还剩半盏，今晚本王一口一口渡给你，一滴都不许漏。',
          '唇间酒痕',
          '唇上还留着昨晚被你咬出的酒香……今夜换你含着喂本王。',
          51,
        ],
        [
          '手掌顺着滚烫脊线滑下，弹开紧绷的黑金胸衣暗扣',
          '金扣弹开的刹那，镂空黑纱顺着呼之欲出的饱满弧度滑落半寸。女王滚烫的娇躯猛地一颤，反手按住你的手掌重重贴在自己剧烈起伏的心口上。',
          '掌心都烫出汗了？既然亲手解开了……不把每一寸都抚平，天亮前别想下本王的榻。',
          '滑落的金扣',
          '那枚黑金暗扣本王没再系紧……随时等你伸手进来。',
          52,
        ],
      ],
    },
    unveiled: {
      name: '卸冠锁腕',
      location: '黑曜深寝',
      title: '龙角与金链臣服',
      lead: '王冠卸了，金链在你手里……今夜想让本王听话，还是被我吃干抹净？',
      scene:
        '讨伐归来的余热未散，细密香汗顺着锁骨滑入深邃紧致的沟壑。焰姬卸下王冠，将战利品黑金龙纹链绕在自己皓腕上，另一端塞进你掌心，跨坐在你膝头俯身逼近。',
      question:
        '只有你敢在战场上号令赤龙……现在寝宫门锁死了，拉紧这根金链，告诉本王你今晚最想怎么欺负我？',
      choices: [
        [
          '收紧金链将她拉落怀中，滚烫的吻袭向敏感的龙角根与锁骨',
          '角根被吻住的瞬间，平日高傲的女王浑身酥软地瘫进你怀里，绯红滚烫的脸颊埋在你颈窝急促娇喘，十指死死攥紧了身下的丝绸床单。',
          '犯规……谁准你亲角根的……腰都软成水了，今晚随你怎样处置都行……',
          '锁腕余温',
          '手腕上还留着昨晚金链缠过的红痕……今晚轻一点，或者更重一点也随你。',
          53,
        ],
        [
          '双手托住她滚烫丰腴的腰臀，任她跨坐俯身掌控今夜节奏',
          '她眼底燃起痴迷而危险的金色火光，散落的红发铺满你的胸膛，随着微醺磨人的弧度俯身咬住你的耳垂，连每一口吐息都湿热得惊人。',
          '乖，别乱动……既然把主动权交给我，天亮之前，你一滴力气都别想留着离开。',
          '绯夜臣服',
          '昨晚天亮前是谁先屏不住呼吸的？今夜本王还要再验一次。',
          54,
        ],
      ],
    },
  }
  function queenCount(st, key) {
    const suit = queen[key]
    if (!suit) return 0
    return suit.choices.filter((c) => st.viewed?.[c[5]]).length
  }
  const extra3d = {
    1: {
      bunny: { name: '暗夜兔女郎', location: '绯夜贵宾厅', unlock: 'crusade' },
      towel: { name: '星泉湿纱浴巾', location: '星夜私汤', unlock: 'crusade' },
    },
    2: {
      bunny: { name: '珍珠兔女郎', location: '潮汐私汤厅', unlock: 'crusade' },
      towel: { name: '潮汐凝露浴巾', location: '月白私汤', unlock: 'crusade' },
    },
    3: {
      bunny: { name: '绯狐兔女郎', location: '月见秘阁', unlock: 'crusade' },
      towel: { name: '绯汤花影浴巾', location: '红叶温泉', unlock: 'crusade' },
    },
    4: {
      field: { name: '黑金龙皇装', location: '黑曜王座' },
      night: { name: '赤龙寝衣', location: '绯纱龙榻' },
      bunny: { name: '赤金兔女郎', location: '魅夜贵宾厅', unlock: 'crusade' },
      towel: { name: '熔泉绯雾浴巾', location: '赤龙秘汤', unlock: 'crusade' },
    },
  }
  function keys3d(id) {
    return [...keys(id), ...Object.keys(extra3d[id] || {})]
  }
  function info3d(id, look) {
    return catalog[id]?.[look] || extra3d[id]?.[look] || null
  }
  function available3d(st, id, look) {
    if (Object.hasOwn(catalog[id] || {}, look)) return available(st, id, look)
    const item = extra3d[id]?.[look]
    if (!item) return false
    if (item.unlock === 'crusade') {
      const crusadeWon = !!(typeof window !== 'undefined' && window.StarCrusade?.loadState?.()?.cleared?.length)
      return !!(st.battles?.[1] || crusadeWon)
    }
    return true
  }
  function current3d(st, id) {
    const saved = typeof window !== 'undefined' ? window.StarCrusade?.loadState?.()?.wardrobe3d?.[id] : null
    if (saved && available3d(st, id, saved)) return saved
    return id <= 3 ? current(st, id) : 'field'
  }
  function picture3d(asset, id, look, variant = 'portrait') {
    if (plates[id + '-' + look]) return picture(asset, id, look, variant)
    if (look === 'bunny' || look === 'towel') {
      const pos = variant === 'thumb' ? '50% 6%' : '50% 10%'
      return `<img class="look-art ${variant}" style="--ratio:0.711;width:100%;height:100%;object-fit:cover;object-position:${pos}" src="${asset(look + id + '.webp')}" alt="">`
    }
    if (id === 4) {
      const file = look === 'night' ? 'boudoir4.webp' : 'asset4.webp'
      const pos = variant === 'thumb' ? '50% 10%' : '50% 14%'
      return `<img class="look-art ${variant}" style="--ratio:0.667;width:100%;height:100%;object-fit:cover;object-position:${pos}" src="${asset(file)}" alt="">`
    }
    return picture(asset, id, 'night', variant)
  }
  function scenery3d(asset, id, look, studio = false) {
    if (plates[id + '-' + look]) return scenery(asset, id, look, studio)
    return `<div class="stage-env">${crop(asset('moonrise.png'), [1254, 1254], [0, 628, 1254, 626], 'terrace')}</div><div class="velour-haze"></div>`
  }
  return {
    catalog,
    queen,
    queenCount,
    keys,
    available,
    current,
    extra3d,
    keys3d,
    info3d,
    available3d,
    current3d,
    picture3d,
    scenery3d,
    count,
    slug,
    picture,
    scenery,
  }
})()
