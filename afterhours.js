// The night keeps a small snapshot of the outfit, letter and selected ending.
// Recreating its script from the choices also keeps the log and replays in sync.
;(() => {
  'use strict'
  const titles = ['', '末班车不停站', '借我明天的声音', '狐狸失物招领']
  const gifts = [
    [],
    [
      ['星期四，雨也算', '弓课报名单', '我会留到最后一个学生走。到时敲两下窗，老师就肯下课。'],
      ['把那一晚还给你', '旧线末班月票', '九点二十七分，你来接我。车要是不开了，我们就一起走。'],
      ['第二把钥匙', '黄铜钥匙', '新规矩，先到家的人煮水。后到的，进门先让我抱一会儿。'],
    ],
    [
      ['盐面包之歌', '贝壳唱片', '我买光了街上所有的盐面包。只为听一听，你还编得出什么词。'],
      ['睡过头的神谕', '一张请假条', '如果你醒得比我早，拜托，往里挪一挪。我喜欢贴着你再睡五分钟。'],
      ['在全城醒来以前', '清晨的点歌单', '下周想听一场下在铁皮屋顶的雨。要是天晴，就听你给花浇水。'],
    ],
    [
      ['跟我吵完这一架', '狐狸爪印', '今天很高兴。真的。你要是不信，尽管来捏我的脸。'],
      ['昨晚的第二碗', '半张赊账单', '我把昨天吃掉啦。今天还饿。明天呢，也很想见你。'],
      ['当心，内有恶狐', '门口的木牌', '你来的时候，我在门口等你。没瞧见人就往下看，门槛上那团白的也是我。'],
    ],
  ]
  // Short greetings depend on her clothes today, while the album and script
  // preserve what she wore that night. Order matches the three keepsakes.
  const greetings = [
    {},
    {
      field: ['弓课结束。来接你的老师？', '旧月票在箭袋里。走吧。', '打开弓匣。钥匙在第二层。'],
      night: ['下雨了。今天来窗边上课吧。', '那扇窗，今天也等你敲两下。', '钥匙收好。今晚我怕冷。'],
      gala: ['学生先生，下节课换你教我跳舞。', '拎着裙摆走四十分钟？背我。', '舞会散了。我们回家？'],
    },
    {
      field: ['祭典上有人点了盐面包之歌。', '今天请假，陪我睡个回笼觉。', '点首歌吧。今天也给你留了位。'],
      night: ['珍珠在打拍子。副歌你来唱？', '五点太早啦。再让我靠一会儿。', '点首雨声。拿这串珍珠伴奏。'],
    },
    {
      field: ['枪杆没折。你那句真话我记着呢。', '今天我请。两份叉烧，对吧？', '门口的恶狐提枪来接你啦。'],
      night: ['你听，我生气时铃声可不一样。', '赊账单呢？就藏在这只袖子里。', '敲门呀。恶狐已经醒了。'],
    },
  ]
  const recollections = {
    11: '半截紫缎带还系在你腕上。自打从灯舟上下来，紫弦每次牵你，都先捻一下那个结。',
    12: '她去面馆取了你们寄存的两双筷子，用布包得好好的。「今晚吃饭的地方，还缺这个。」',
    16: '月票夹里露出你们领舞的合影。背面两行签名，你的字果然比她的大得多。',
    17: '你把上次留在外套里的长手套还给她。她翻开手套口。「周四补课。时间对了，地点我得改一改。」',
    21: '从北境回来，她没再寄过信。今天月票背面，却又出现那个熟悉的落款。「想你的紫弦」。',
    22: '她很自然地叫了你的名字。自从在北塔练过那一晚，她私下再没叫过你一声团长。',
    33: '墙上钉着两张价目表，一张是今天的鱼价，另一张有音符。倒数第二个音上，趴着你们那只小生蚝。',
    34: '她清了清嗓子。你闭着眼也叫出了她的名字。她把两只手都伸进你大衣的同一个口袋里，像离开盐泉那晚。',
    39: '你腰上的樱花铃一响，柜台下的纸狐狸齐刷刷抬头。绯雪叹了口气。「早知道就给你挑个哑的。」',
    40: '柜台上压着一张揉皱的小抄。上回在山门口没让你瞧见的字，如今添了一句。「他先约我了。高兴。」',
  }
  const letters = [
    {},
    {
      field0: '上次那一箭，你放了水。车上还有一场赌局。这回你要是赢了，记得开个大价钱。',
      field1: '瞧，靶心那张纸的背面。你当我只练了「约我」两个字？往下看，还有你家窗户的尺寸。',
      night0: '上回在露台，我睁着眼。你那时候偷偷靠过来，连耳坠都舍不得碰。今天试试让它响一声？',
      night1: '手给我。腕上那条缎带打了个死结，刚好需要一个跟我跳过舞的共犯。',
      gala0: '车票也得签字。你在我手心签过一回，我可认得笔迹。别又写「守备团」。',
      gala1: '哼了一路也没想起那支安可曲的最后两小节。等车开了，借我你的肩，咱们再跳一次。',
    },
    {
      field0: '我的许愿贝也来啦。今天先放过你的耳朵。待会儿，得借我更贵重的一样东西。',
      field1: '我今天只收了半扇祭帘，就开始想念跟你逃跑的那晚。最后两扇是同事替我收的。',
      night0: '借我牵一下。珍珠硌出来的印子早没了。这回我想牵多久就牵多久，好不好？',
      night1: '不用闭眼。珍珠在左边，今晚的好运气也在左边。来，坐到我这一边。',
    },
    {
      field0: '还欠八句真话呢。今天掌柜开恩，准你拿一句难听的抵八句好听的。',
      field1: '你在我手上写的那个日子，我拿针绣在袖子里了。你看，下面还空着好几行呢。',
      night0: '欠你的第二个吻，我可没赖账。不过先把这桩官司断清楚，利息好商量。',
      night1: '认得这根山茶簪子吧？你拨响铃铛那晚掉的花。今天它得上堂作证。',
    },
  ]
  // An actual portrait response leaves an echo in the next act. Keep only the
  // first touch point in the timeline, so a rewind can also undo it.
  const echoes = [
    {},
    {
      field:
        '*紫弦解下箭袋，把一枚软木箭头放到你手心。「刚才你一碰我，差点就把这件事说漏了。那扇窗，以后也归你敲。」',
      gala: '*她把你的手藏进手套宽大的袖口。「上车时我就想这么做。礼裙太碍事，幸好你先往我这里挪了一点。」',
      night:
        '*她把一小片星纱缠到你手指上。「刚才你碰我的时候，我就想好啦。天黑，怕你找不到回来的路，留一点星光给你。」',
    },
    {
      field:
        '*她摘下那朵沾着面粉的白花，别在你的胸前。「刚才你碰我，花瓣跟着抖了好半天。你再碰一下，瞧瞧它还记不记得？」',
      night: '*璃歌抓过你刚才伸向她的那只手，把一串珍珠绕上手腕。「下回你要是又想偷偷靠近，我就听得见了。」',
    },
    {
      field: '*她的耳朵朝你偏过来一点。「刚才你伸手，我都想让你再摸摸我的耳朵。讨厌，生个气也这么难。」',
      night: '*绯雪把刚才让你碰响的那枚金铃收进薄袖。「等我把这一段说完，再准你过来哄我。」',
    },
  ]
  function echoLine(id, r, quiet) {
    if (!letters[id][r.note]) return ''
    return quiet ? '*她带来了上次邀约的私笺，折好交给你。' : letters[id][r.note]
  }
  // A leading * denotes narration, > is the player. All other lines are hers.
  const scene = (time, place, title, lines, choices) => ({
    time,
    place,
    title,
    lines: lines.filter(Boolean),
    choices,
  })
  function purple(r, quiet) {
    const { a, b, look, move, play, flag } = r
    const ending = gifts[1][b]
    return [
      scene(
        '19:26',
        '西山悬轨 · 候车亭',
        '一张过期在即的月票',
        [
          '*有人往你家窗框上射了一箭。箭头包着软木，箭尾穿了两张悬轨月票。楼下，紫弦正对你做口型。',
          '下、来。还有六分钟。别穿那双要系三排鞋带的靴子。',
          {
            field: '*你赶到车站时，她还背着弓。箭袋里全是包了软木的箭。你问她打算敲几遍窗。她说，看你赖多久。',
            night: '*她把暗紫的纱拢到膝上，露出坐垫下两只沾泥的靴子。跑来车站的路上，她居然还有空换鞋。',
            gala: '*她把礼裙铺满半条长凳。你刚想站着，她就挪开裙摆，空出一小块，刚够你们紧挨着坐。',
          }[look],
          echoLine(1, r, quiet),
          recollections[move] && '*' + recollections[move],
          '*两张月票的起讫日期完全一样。她那张打满了孔。写着你名字的这张，一次都没用过。',
          '>这是从前去靶场的那班车？我记得，今晚之后就要拆轨道了。',
          '嗯。最后一趟。沿途不停，除非有人知道怎么叫它停。',
          '*车门合拢。她把剪票钳放在你手边，自己却低头研究起了窗缝。',
        ],
        ['先问她，这张票等了我多久', '在我的票上，打一个跟她一样的孔']
      ),
      scene(
        '19:41',
        '悬轨 · 七号车厢',
        a ? '这一回算数' : '每周四的空位',
        [
          ...(a
            ? [
                '*咔哒。两个孔对得分毫不差。贴着窗子看过去，两张票之间浮起一片淡金色的星光。',
                '你倒舍得。我揣了它整整一个月，一回也没敢打。',
                '>现在咱们算一起坐过这趟车了。下一站呢？',
                '你就不问问，我想把你拐去哪里？',
                '>从前的靶场。你紧张的时候会摸护指。从西站到这儿，你已经摸了六次。',
                '……七次。还有一次在你看窗外的时候。',
              ]
            : [
                '四个星期四。头一个周四你问我晚上有没有空，我说有。结果你给我排了个夜班。',
                '>等等。那天你还特意把头发放了下来。',
                '对。还抹了香水。值班室的蚊子倒是挺喜欢的。',
                '*你想起后来那三天，每到七点，窗下都会响起一声短短的弓弦。你一直以为她在校弓。',
                '>第四个周四，怎么没上来敲门？',
                '我想，兴许只有我一个人觉得，两个人一块儿下班，是件值得盼一整天的事。',
              ]),
          flag === '灯' && '*那盏从防波堤救下的琥珀灯还在。紫弦把它垫到票下，细小的针孔顿时亮了一排。',
          flag === '曲' && '*你拧了半圈八音簧。她听着那段你们夺回来的旋律，把两张票一齐按在验票盘上。',
          '*车顶的星盘亮起来。三颗金星固定不动，背后的三颗月白星却能跟着铜圈转。',
          '让三颗白星盖住金星。旧靶场那站就能亮灯。再过一座桥，我们可真得走回去了。',
        ],
        'game'
      ),
      scene(
        '20:12',
        '白榆巷 · 旧靶场',
        '背对靶心的两把椅子',
        [
          play.help
            ? '*她从背后环住你，托着你的手腕转到最后一格。车身一晃，你们的额头碰到一起。「好吧，这下算平手。」'
            : r.note === 'field0' && !quiet
              ? '*三对星点亮成金色。她把握弓的手郑重交给你。「这次你赢。下车以后，记得向我讨赌注。」'
              : '*三对星点对得严丝合缝。她拍了一下你的手心。「满环。下回换你教我了。」',
          '*末班车在荒草丛里停了半分钟。靶场的木门竟是新漆的。窗内堆着弓胚，窗外放着两把背对箭靶的椅子。',
          r.touch && echoes[1][look],
          '左边这把扶手松，明天我就修。右边给你。',
          '>你把这里租下来了？',
          '一年。往后每周四教人做弓。楼上还有间小屋。我想先在这儿住一阵。',
          a
            ? '>我也摸了七次口袋。你猜我为什么把票留在里面？怕你只肯让我坐这一趟。'
            : '>上个月那几个周四，我都绕来过车站。你不在，我还以为你只想快点下班。',
          '*她停下摆碗筷的手。很久，你听见她颇为懊恼地笑了一声。',
          a
            ? '那就把它收好。线路拆了，地方还在。从城里走上来，只要四十分钟。'
            : '咱俩一个在窗下，一个在站前。出任务要是这么碰头，早被开除了。',
          r.note === 'field0' && !play.help && !quiet
            ? '至于刚刚的赌注……下个周四，你要是愿意再来，想让我在报名簿上怎么写咱们的关系？'
            : '那我问清楚。下个周四，你愿意再来吗？以什么身份？',
        ],
        ['「学生。」请她收下第一笔学费', '「来接你下班的人。」今晚先练一次', '「想和你住在这儿的人。」']
      ),
      scene(['21:30', '21:27', '23:16'][b], ['弓坊 · 第一堂课', '旧站 · 下山路', '弓坊 · 阁楼'][b], ending[0], [
        ...[
          [
            '*你在报名簿第一行写下名字，把整袋硬币全推过去。紫弦只拈出最小的那一枚。',
            '多了。我教初学的人做弓，第一年只收木料钱。',
            '>那多出来的，能不能预订下课以后的老师？',
            '下雨也来接我吗？',
            '>下雨也来。老师想去哪儿？',
            '*她把右边那把扶手完好的椅子挪近些，坐进你怀里，拉着你的手去试第一根弓弦。',
            '就这儿。你听，绷得太紧会有杂音。放松一点……嗯，我说的是你的手。',
            '*雨真下起来了。两个人听了大半晚。临走你才想起，报名簿还缺一栏。',
            '跟老师的关系？我替你填过了。写的「恋人」。你自己看，有没有错字。',
          ],
          [
            '*你把松动的扶手修好，走到窗外，在木框上敲了两下。她没抬头，笔尖还在账簿上飞快地走。',
            '>紫弦，下班了吗？我想跟你一起回去。',
            '马上。等我把这行字算完。',
            '*你从窗边看过去。那一行从左到右，全是根本不需要加起来的零。',
            '我想听你再问一次。这个月的周四，有四个呢。',
            '*你问到第三次，她就从窗里探出身子，一把揽住了你的肩。',
            quiet
              ? '*窗内的灯在你们头顶晃了半晌。她终于肯合上账簿。'
              : '*她隔着窗台吻你。耳坠果真响了一声。到第四次，问话的人和答话的人都忘了词。',
            '*下山的路要走四十分钟。她走了三步，回头冲你伸出手，像是接了一个迟到很久的人。',
            a
              ? '留着这张票吧。以后每个周四，我们自己打一个孔。'
              : '你那张票，不剪了。等哪天吵架，拿它来找我。过期也认。',
          ],
          [
            '*这次轮到她盯着你看了好一会儿。你以为她要解下钥匙，她却从桌下摸出一张卷尺。',
            '床宽四尺。你翻一次身，咱俩就得有一个落在地上。',
            '>那我睡靠墙这边。你还有什么顾虑？',
            '有。我有时候半夜起来画图。早上脾气不好。两个人闹别扭，我还喜欢躲到屋顶去。',
            '>行。屋顶那把梯子别收。我想上去找你。还有，早上我会打呼噜。',
            '*她把卷尺拉到头。啪，松了手。小小一把黄铜钥匙顺着尺带滑进你的掌心。',
            '今晚先试一晚？有件事，刚才我没好意思提。',
            quiet
              ? '我睡觉喜欢抢被子。你得靠近一点。'
              : '我想醒过来的时候，伸手就能摸到你。你要是也想，就把灯拧暗一点。',
            '*天刚亮，你听见她在窗框上敲了两下。两年来，头一次，你不必下楼去回这个暗号。',
            '>在呢。',
          ],
        ][b],
      ]),
    ]
  }

  function tide(r, quiet) {
    const { a, b, look, move, play, flag } = r
    const ending = gifts[2][b]
    return [
      scene(
        '18:53',
        '回音礁 · 潮声馆',
        '有一通明早的来电',
        [
          '*璃歌掀开一只银螺的盖子。沙沙的潮声退下去，里面传出你的声音，困得像刚刚睡醒。',
          '>「璃歌，我后悔了。」',
          '*咔。螺口合上了。她往一杯热牛奶里放了一块糖，想了想，又添了两块。',
          '你听清了？很好。我不用一个人琢磨到天亮了。',
          {
            field: '*她还穿着祭衣。白花上沾了一小点面粉。你伸手去拂，闻到她指尖有一股刚出炉的黄油味。',
            night: '*她伏在收音台上。两串珍珠垂进铜喇叭，滚过一层又一层回声，像是有人在一旁下了一小阵雨。',
          }[look],
          echoLine(2, r, quiet),
          recollections[move] && '*' + recollections[move],
          '>我从没对你说过这句话。',
          '还没说。这里的银螺能听见下一次满潮时，有人对着它说的头一句话。明早五点零七分。',
          '*她把更甜的那一杯留给自己。你这才发现，杯底的勺子在很轻地打颤。',
          '咱们今晚才刚开始。你说，得出了多大的岔子，才能让你后悔呀？',
        ],
        ['把银螺翻过来，先问她在怕什么', '凑到螺口，试着给明早的自己捎句话']
      ),
      scene(
        '20:05',
        '潮声馆 · 录音间',
        a ? '给一个睡过头的人' : '她藏在舌尖下的事',
        [
          ...(a
            ? [
                '>五点的我，听好了。待会儿醒来，先去抱抱她。再敢只说半截话，今天别想吃早饭。',
                '*银螺里传出一声含混的笑。你瞪大了眼睛，直到看见璃歌双手拢在另一只喇叭上。',
                '听见了。抱多久的事，能不能也捎一句？',
                '>一直抱到有人饿了。你笑了就好。刚才我真担心你要哭。',
                '才没哭。我刚刚在想，是不是不该把你叫到这里来。',
              ]
            : [
                '小时候我学唱祷歌，第一句就是「愿你永不追悔」。有时候一天得唱四十八遍。',
                '>怪不得一听我这么说，你就往牛奶里加糖。',
                '我差一点就要把螺砸了。还好它挺贵的。',
                '*她轻轻笑了一声，把自己的杯子递给你尝。底下还有大半块糖没化。',
                '我都知道你会说什么。「没关系，璃歌，不用管我。」偶尔也让我管一管嘛。',
              ]),
          flag === '蓝' && '*你们从回音礁带回来的蓝贝壳，在桌角学了一声你的咳嗽。她把它换到离话筒最远的地方。',
          flag === '白' && '*白贝壳里装着老剧院二十七年前的掌声。璃歌放了一小段给你听。「今晚的听众，比这还多呢。」',
          '*她指向墙上一排细细的铜管。它们通到全城每一间有许愿贝的厨房、铺子和渔船。',
          '明天轮到我值早潮。头一次可以自己挑唱什么。今天烤面包的时候，我编了一首特别不像样的歌。',
          '先替我把前奏弹出来吧。银螺听到这一段，会把明早那句话后面的声音也带过来一点。',
        ],
        'game'
      ),
      scene(
        '22:48',
        '潮声馆 · 海风窗',
        '一首不能许愿的歌',
        [
          play.help
            ? '*她一根一根轻点你的手指，替你补完了最后一段。贴着你手背的那只手，已经不再发抖了。'
            : '*最后一颗音落定，两个螺口同时张开。璃歌高兴得拿鼻尖在你脸上蹭了一下。',
          '*「璃歌，我后悔了。」这回声音后面，跟着咔嚓一声脆响。紧接着，你们听见她笑到直打嗝。',
          '>你笑的时候，我该是在吃什么。要不就是把一根凳子坐断了。',
          '是盐面包。我用你的早饭写了一首情歌。第一句是「盐粒蹦到你的嘴唇上」。',
          '>第二句呢？',
          '我去拿。然后就哼不下去了。你那天也没等我拿，自己凑过来的。',
          r.touch && echoes[2][look],
          '*你这才看见她铺了一桌子的退稿。有一张已经折成小船，开头是「谨向各位致歉」。',
          '万一明早，他们想听的是顺风顺水，我却只想跟你分一块面包呢？',
          a
            ? '离五点还有六个钟头。你答应的那个拥抱，我可以先支取一点吗？'
            : '我知道了。今晚我也说一次任性的话。天亮以前，你留在这里陪我好吗？',
        ],
        ['留下来，陪她把副歌写完', '把请假条折成船，请她一起放个假', '接通全城的铜管，向她点一首歌']
      ),
      scene('翌晨 05:07', ['潮声馆 · 早潮直播间', '西礁 · 背风的屋檐', '潮声馆 · 点歌台'][b], ending[0], [
        ...[
          [
            '*天微亮。你趴在谱架上，脸上压出五条平行的红印。璃歌拿笔在你颊边添了一颗音符。',
            '五线谱先生，醒一醒。再不醒我就要一个人把你写的副歌全唱啦。',
            '>璃歌，我后悔了。',
            '*她愣住。你咬了一口烤脆的盐面包。咔嚓。',
            '>我昨晚为什么要押「香」这个韵？「从此我俩像两根烤肠」，真得唱吗？',
            '*她笑到打嗝，伸手扳下通往全城的铜闸。你赶紧把最后两口面包都咽了。',
            '各位早。今天这首歌里藏着两根烤肠。唱到那一句，麻烦大家也跟着唱。',
            '*你在第二遍才敢开口。窗下的第一艘渔船已经会唱副歌，船长给你们抛上来两条活蹦乱跳的鱼。',
            '你听。有人吹口哨给咱俩伴奏呢。',
          ],
          [
            '*她把小纸船送到隔壁值事的窗下。船回来的时候，上面多了个唇印，还有四个大字。「好好睡觉。」',
            '*屋檐下只容得下一张吊床。你们商量好，五点起来看日出。说好这句话的是你。',
            '醒醒。五点零七分了。天边有一整条粉红色的……',
            '>璃歌，我后悔了。',
            '*你翻了个身。两个人一起滑到草席上，压碎了纸袋里最后一只盐面包。咔嚓。',
            '*她笑得直打嗝。那只银螺在吊床上摇来摇去，悄悄合上了盖。',
            '>早知道五点就得放开你，昨晚该跟你约明年看日出。',
            quiet
              ? '明年，也要跟我约在同一个屋檐下哦。'
              : '*她从你唇边拈起一粒盐。第二粒，是用吻取走的。你们让那条粉红色的云独自在天边游了很久。',
            '那我给这个愿望盖个章。明年的事也说好了。',
          ],
          [
            '*点歌台的铜闸开了一道缝，青色小灯沿着海岸一盏一盏亮起。你的声音从自己的口袋里传了出来。',
            '>璃歌，我后悔了。',
            '*咔嚓。你把盐面包一分为二。她在话筒前捂着嘴直打嗝。盼了一夜的下半句话，这回终于轮到你自己来说。',
            '>我本来点了一首情歌。昨天听见她在窗边练了一个晚上，我改主意了。我想点她练完，忘了关窗的那一段。',
            '……那一段，只有我在跟海鸥吵架呀。',
            '>对。你对它说「那一半是给我喜欢的人留的。你有本事，自己去喜欢一个呀」。',
            '*渔市先响起一阵大笑。接着，沿岸的许愿贝里冒出一句又一句点播。',
            '*鱼贩想听他太太打牌时的笑。灯船上的人想听烧开的水壶。水手说，能不能让他听听城南的夏蝉。',
            '我以为大家一大早，都有好多心愿要交给我。',
            '*她把值班簿翻到下周，在自己的名字旁边加上你的。再把空下来的那一页，郑重写上「想听的声音」。',
            '第一首我来点。先生，唱完了歌，回家路上还愿意一直牵着我吗？',
          ],
        ][b],
      ]),
    ]
  }

  function fox(r, quiet) {
    const { a, b, look, move, play, flag } = r
    const ending = gifts[3][b]
    return [
      scene(
        '19:10',
        '山脚 · 狐狸失物铺',
        '失物，一场吵架',
        [
          '*黄昏，有只纸狐狸衔着一张盖满爪印的单子来找你。「凭单领取昨夜遗失的吵架一场。过时不候。」',
          '*你到铺里时，绯雪正在给三只纸狐狸分一条烤鱼。见你进来，它们齐刷刷转身，拿尾巴对着你。',
          '总算来了。先说好，昨晚我可没跟你吵架。',
          '>我知道。昨晚我们连面都没见着。',
          {
            field: '*她把灵枪横在膝上。枪杆上挂着三串刚烤好的年糕，最焦的那一串，她拿尾巴护得好好的。',
            night: '*她绯色的薄袖垂到柜台下。尾巴在袖口里拱来拱去，悄悄把最焦的那串年糕卷到你手边。',
          }[look],
          echoLine(3, r, quiet),
          recollections[move] && '*' + recollections[move],
          '*昨天说好一起吃晚饭。城门落锁前，你被叫去替班，托一只纸狐给她送了个信。回信只有两个字。',
          '「好呀。」喏，白纸黑字。客官您觉得，哪儿像是要吵架？',
          '*话音刚落，三只狐狸一起冲你龇了牙。',
        ],
        ['拿烤鱼去贿赂跑腿的小狐狸', '学她的口气，把「好呀」念给她听']
      ),
      scene(
        '20:32',
        '失物铺 · 灯下',
        a ? '第四种念法' : '一条鱼买来的证词',
        [
          ...(a
            ? [
                '>好呀。好、呀。好呀？',
                '一个比一个难听。你学的是我，还是山门口讨酒喝的乌鸦？',
                '*纸狐把那张回信翻过来。纸背上压着一道极深的墨痕。落笔的人，差点把纸戳穿。',
                '>我好像知道第四种该怎么念了。',
                '你试试。',
                '>……我不想你去替那个班。',
                '*绯雪没接话。最靠近你的那条尾巴，慢吞吞地从你的脚边缩了回去。',
              ]
            : [
                '*一片鱼肚下去，纸狐狸叛变得相当彻底。它往桌上一倒，亮出肚皮上的铺子印章。',
                '>「原件太长，另行寄存。」原来你还写了长的？',
                '你怎么光听它的。它上回还编排我偷吃供果。',
                '>那回我替你付的钱。',
                '……啧。挑我记性不好的时候翻旧账。',
                '*她扔给纸狐一片鱼尾巴。你发现，柜台里头还摆着一份冷掉的晚饭。筷子连纸套都没拆。',
              ]),
          flag === '断' && '*你们在夏夜祭剪开的两截红线，正好各绑着一束回信。她解下自己那截，绕回了小指。',
          flag === '连' && '*夏夜祭留的那根长红线，竟被她借去拴了三只纸狐。她刚松开线头，它们就跳上柜台。',
          '行了。狐狸铺专收没说出口的话。昨晚送信的把我写废的那张也叼来了。',
          r.note === 'night1' && !quiet
            ? '*山茶簪尖点过三只纸狐狸。它们一个接一个张开口。绯雪侧耳一听。「只有一句真话。猜猜，谁送的信？」'
            : '三只里只有一只说真话。想看原信，就从它们嘴里把送信的那只认出来。',
        ],
        'game'
      ),
      scene(
        '21:18',
        '山下食街 · 空摊前',
        '你把哪一句当真了',
        [
          play.help
            ? '*绯雪按住你的手，点破最后一句谎话。纸狐狸摊成一张长长的信纸，边角全是油。'
            : '*被你识破的纸狐狸转了两圈。绯雪在它身后叹气。「就不能装得再像一点？」',
          '*原信开头写着「好呀」。往下，每个字都比上一个字大。「既然谁找你都可以，为什么只有我得等到下回？」',
          '>昨天我问过你。你说，城门要紧。',
          '城门当然要紧。你知道我后来是怎么知道实情的？',
          '*她让你看昨夜的账单。来吃宵夜的是本该值夜的两个人。一人一碗，加了两份叉烧。',
          '>他们说赶着过纪念日。我就想，反正咱俩……',
          '反正我好哄。给一串烤年糕，再夸两句懂事。你看，我替你把这句也说了。',
          r.touch && echoes[3][look],
          '*你想去牵她。她把手藏进袖子。过了一会儿，一小截尾巴伸出来，轻轻钩住你的小指。',
          '我现在还挺生气的。要是我不把它说成一个笑话，你还肯坐在这儿听吗？',
        ],
        ['「肯。」把长凳转过来，坐到她对面', '把昨晚的账单翻过来，还她一次选择', '拿出两人的值班簿，请她跟你立个规矩']
      ),
      scene(['22:03', '23:02', '23:54'][b], ['山下食街 · 长凳', '面摊 · 昨日席', '山腰 · 绯雪家门口'][b], ending[0], [
        ...[
          [
            '>你刚才有一句说错了。我连年糕都没买。是你刚刚留给我的。',
            '还知道啊。你上次夸我懂事，我差点把枪杆捏折。',
            '>那次我也以为你不介意。对不起。以后有人求我调班，我先来问你。',
            '也不全对。你要是真想陪我，自己就能跟人说不。干吗回回都要我做坏狐狸？',
            '*你张了张嘴，想起了好几件差点又要拿来辩解的事。最后你只说了一句。',
            '>嗯。这个不该丢给你。昨天该我说，我也要去见喜欢的人。',
            '*她低头看了很久自己的鞋尖。尾巴从桌底下绕过来，一条接一条，全搭到你膝头。',
            '这句我愿意听。再说一遍。就当我还在生气。',
            '*夜摊老板来收凳子时，发现你们俩坐在同一头，另一头翘到了半空。纸狐狸在失物单上重重印下两枚爪印。',
          ],
          [
            '*账单背后印着失物铺的规矩。「昨日席，凭未拆的筷子入座。一炷香之内，可重开昨夜的摊子。」',
            '>昨天该我自己推掉那次换班。对不起。我想重来一次。你也可以不来。',
            '*绯雪取走筷子。白雾散开时，你看见昨晚的自己在巷口低头写信。她走过去，一把抽走了笔。',
            '你，有约了。去给那两位把门带上。',
            '*昨晚的你愣愣地走了。她转身回到你对面，带着点儿凶狠地掰断了那双连在一块的筷子。',
            '发什么呆。我要的是今天这个听完了还没跑的。加两份叉烧，你掏钱。',
            a
              ? '*你问她能不能往她那边挪一挪。这次她慢慢地说了第五种「好呀」。你一听就懂。'
              : '*她把碗里的半个蛋夹给你。柜台上那份冷饭，变成了掌心里一张热烘烘的赊账单。',
            '*香早就灭了，空摊前的两碗面却还冒着热气。老板隔街喊，「明天还来吗？」',
            '>来。明晚我们俩都有约了。',
          ],
          [
            '*两本值班簿摊在门槛上。你用笔把写着「休」的那一栏仔仔细细涂黑。',
            '>我总把休息那格当作空的。昨天害你白等了一晚上，对不起。往后，跟你约好的日子，我自己守着。',
            '万一真有急事呢？',
            '>那就上山来敲门。我去守城门，想请你跟我一起去。',
            '*绯雪抬手摸摸你的额头。「终于想起来了？我手里这杆枪，又不光是用来烤年糕的。」',
            '*她把门口写着「内有恶狐」的小木牌卸下来，翻到背面。上面已经刻着你的名字，旁边还有一大块空白。',
            '我一直想跟你说，就算我真生气了，你也可以来找我。门牌挂你那边，轮到你生气的时候，也得让我进门。',
            quiet
              ? '*你在空白处写下她的名字。绯雪眯着眼，抬手摸了摸还没干的墨。'
              : '*你把她的名字写在自己旁边。她凑过来吻你。木牌从你们中间滑了下去，门从里面轻轻合上。',
            '*第二天，三只纸狐蹲在你家新挂的牌子底下。有人来替人换班，它们便一齐亮出肚皮。「有约。」',
          ],
        ][b],
      ]),
    ]
  }

  const tales = [null, purple, tide, fox]
  const gameNames = ['', '对准星盘', '弹响银螺', '纸狐辨言']
  const pad = (n) => String(n).padStart(2, '0')
  const part = (line, name) =>
    line[0] === '*' ? ['旁白', line.slice(1)] : line[0] === '>' ? ['你', line.slice(1)] : [name, line]
  function progress(st, id) {
    const slot = st.afterhours?.[id]
    return {
      total: gifts[id]?.length || 0,
      seen: gifts[id]?.filter((_, i) => slot?.album?.[i]).length || 0,
      running: !!slot?.run && !slot.run.done,
      title: titles[id] || '',
    }
  }
  function keepsakes(st, id) {
    const slot = st.afterhours?.[id]
    if (!slot?.album || !gifts[id]) return []
    const look = Wardrobe.current(st, id)
    const latest = slot.latest ?? (slot.run?.done ? slot.run.b : gifts[id].findIndex((_, i) => slot.album[i]))
    return gifts[id].flatMap(([title, name], idx) =>
      slot.album[idx] ? [{ idx, name, title, line: greetings[id][look][idx], latest: idx === latest }] : []
    )
  }
  const newPlay = () => ({ step: 0, wrong: 0, help: false })
  function fresh(st, id) {
    const recent = st.lastNote?.[id]
    const note =
      recent && st.letters?.[Wardrobe.slug(id, recent.look, recent.route)] ? recent.look + recent.route : ''
    const kept = st.moves?.[id]
    const end = st.endings?.[kept]
    const move = end?.id === id ? kept : 0
    const flag = Object.values(end?.flags || {}).find((v) => ['灯', '曲', '蓝', '白', '连', '断'].includes(v)) || ''
    return {
      v: 1,
      look: Wardrobe.current(st, id),
      note,
      move,
      flag,
      chapter: 0,
      line: 0,
      a: 0,
      b: 0,
      play: newPlay(),
      touch: null,
      done: false,
    }
  }
  function completeTrial(id, r, value, chime) {
    const resolution = globalThis.StarportRules?.('story.trial', {
      id, value, play: r.play, target: id === 1 ? starTarget(r) : id === 2 ? song(r) : foxOrder(r)[2],
    })
    if (resolution) {
      r.play = resolution.play
      if (resolution.chime) chime(resolution.chime)
      return resolution.done
    }
    const p = r.play
    if (value === 'help') {
      p.help = true
      return true
    }
    const n = Number(value)
    if (id === 1) {
      p.turns = (p.turns || 0) + 1
      p.step = (p.step + n + 8) % 8
      return p.step === starTarget(r)
    }
    if (id === 2) {
      const notes = song(r)
      if (value === 'listen') {
        chime(notes)
        return false
      }
      chime([n])
      if (n === notes[p.step]) {
        p.step++
        p.error = false
      } else {
        p.step = 0
        p.error = true
        p.wrong++
      }
      return p.step === notes.length
    }
    if (n === foxOrder(r)[2]) return true
    p.wrong |= 1 << n
    return false
  }
  const starTarget = (r) => (r.a ? 3 : 6)
  const song = (r) => (r.a ? [2, 0, 1, 2] : [0, 2, 1, 0])
  const foxOrder = (r) => (r.a ? [1, 2, 0] : [0, 1, 2])
  const keyButton = (text, act, val = '', extra = '') =>
    `<button type="button" data-ah="${act}" data-val="${val}" ${extra}>${text}</button>`
  const smallIcon = (kind, title, name, label = title) =>
    keyButton(
      icon(kind, 18) + (label ? '<span>' + label + '</span>' : ''),
      name,
      '',
      `aria-label="${title}" title="${title}"`
    )
  function starGame(r) {
    const gap = (starTarget(r) - r.play.step + 8) % 8
    const constellation = [
      [0, -45],
      [-32, 9],
      [17, 33],
    ]
    const dots = (fill, fixed) =>
      constellation
        .map(([x, y]) =>
          fixed
            ? `<circle cx="${x}" cy="${y}" r="7.5" stroke="${fill}" stroke-width="2" fill="#e5b8674a"/>`
            : `<path transform="translate(${x} ${y})" d="M0-9Q2-1 8 0Q1 1 0 9Q-1 1-8 0Q-1-1 0-9" fill="${fill}"/>`
        )
        .join('')
    return `<div class="ah-dial">${keyButton('<kbd class="ah-kbd">←</kbd>' + icon('rewind', 23) + ' 左转', 'try', -1)}
      <svg viewBox="-64 -64 128 128" aria-hidden="true" fill="none">
        <circle r="60" fill="#160f2acf" stroke="#e8c793"/><circle r="56" stroke="#e8c793" stroke-dasharray="1 6.33"/>
        <path d="M0 -62V-54 M0 62V54 M-62 0H-54M62 0H54" stroke="#fff1b8" stroke-width="2"/>
        ${dots('#ffca63', true)}<g class="ah-rotor" style="transform:rotate(${-45 * gap}deg)" transform="rotate(${-45 * gap})"><path d="M0 -45L-32 9L17 33Z" stroke="#c6cffaaa"/>${dots('#fff', false)}</g>
      </svg>
      ${keyButton('右转 ' + icon('rewind', 23) + '<kbd class="ah-kbd">→</kbd>', 'try', 1)}
      </div><p class="ah-guide" role="status">白星转入金环　·　${r.play.turns ? (gap > 4 ? '向左 ' + (8 - gap) : '向右 ' + gap) + ' 格' : '方向键 ← → 或按钮每次转一格'}</p>`
  }
  function shellGame(r, demo) {
    const labels = ['低', '中', '高']
    const p = r.play
    return `<div class="ah-staff${demo ? ' ah-demo' : ''}">
      ${song(r)
        .map(
          (k, i) =>
            `<i class="${i === p.step ? 'active' : i < p.step ? 'sung' : ''}">${!demo && i < p.step ? icon('check', 15) : labels[k]}</i>`
        )
        .join('')}
      ${keyButton(icon('sound', 16) + ' 示范<kbd class="ah-kbd">D</kbd>', 'try', 'listen')}
      </div>
      <div class="ah-keys">${labels
        .map((s, i) =>
          keyButton(
            `<kbd class="ah-kbd">${i + 1}</kbd><svg viewBox="0 0 40 32" aria-hidden="true">
      <path fill="#74ded855" stroke="currentColor" d="M15 29Q-8 11 10 6Q12 1 18 3Q22-1 27 4Q34 3 34 9Q43 14 25 29Z"/>
      <path fill="none" stroke="currentColor" d="M10 6L16 26M18 3L19 26M27 4L22 26M34 9L24 26M15 29H25"/>
      </svg>${s}音`,
            'try',
            i
          )
        )
        .join('')}</div>
      <p class="ah-guide${p.error ? ' ah-warn' : ''}" role="status">${p.error ? '「再来一次。」从左起第一音重弹' : '依次弹出上方四个音　·　' + p.step + ' / 4'}</p>`
  }
  function foxGame(r) {
    const hues = ['#fa7967', '#fff6e2', '#9e95cf']
    const names = ['赤狐', '白狐', '墨狐']
    const [one, two, three] = foxOrder(r)
    const words = []
    words[one] = '是' + names[two] + '送的'
    words[two] = '不是' + names[three] + '送的'
    words[three] = names[two] + '没送信'
    const faces = names.map((name, i) => {
      const wrong = r.play.wrong & (1 << i)
      return keyButton(
        `<kbd class="ah-kbd">${i + 1}</kbd><svg viewBox="0 0 50 40" aria-hidden="true"><path fill="${hues[i]}" stroke="#ffe0bd" d="M2 1 16 8 25 6 34 8 48 1 43 26 25 38 7 26Z"/>
        <path fill="#692039" d="M6 6 10 18 15 11M44 6 40 18 35 11M12 19L21 23 18 24ZM38 19L29 23 32 24ZM22 30H28L25 33Z"/>
        <path fill="#ffe8c6" opacity=".62" d="M6 21L19 26 25 38 8 27ZM44 21L31 26 25 38 42 27Z"/>
      </svg><b>${name}</b><span>${words[i]}</span>`,
        'try',
        i,
        wrong ? 'disabled' : ''
      )
    })
    return `<div class="ah-foxes">${faces.join('')}</div>
      <p class="ah-guide${r.play.wrong ? ' ah-warn' : ''}" role="status">${r.play.wrong ? '它摇了摇头。假设是' + names[two] + '，三只会说几句真话？' : '只有一句为真　·　选出送信的纸狐'}</p>`
  }
  function trial(id, r, demo = false) {
    return `<div class="ah-trial">
      <div class="ah-cue"><strong>${gameNames[id]}</strong>${keyButton(['', '让她握着手转', '请她合奏', '请她帮忙辨认'][id] + icon('next', 15), 'try', 'help')}</div>
      ${[null, starGame, shellGame, foxGame][id](r, demo)}</div>`
  }

  function mount(root, ctx) {
    const { id, by, asset, st, save, sfx, home, chapterCount, bond } = ctx
    const { name } = by(id)
    const direct = ctx.replay != null
    const leave = direct ? ctx.memories : home
    const exitLabel = direct ? '返回长廊' : '返回当前邀约'
    const slot = st.afterhours?.[id] || {}
    const replayRun = (entry, chapter) => ({ ...entry, play: { ...entry.play }, chapter, line: 0, done: false })
    if (direct) {
      if (!slot.album?.[ctx.replay]) {
        root.innerHTML = '<button class="ctl">这件纪念品还未收录，返回长廊</button>'
        const back = root.querySelector('button')
        back.onclick = leave
        return () => {
          back.onclick = null
        }
      }
    } else {
      st.afterhours ??= {}
      st.afterhours[id] = slot
      slot.album ??= {}
      if (slot.run?.v !== 1 || !Wardrobe.available(st, id, slot.run.look)) slot.run = fresh(st, id)
    }
    let run = direct ? replayRun(slot.album[ctx.replay], 3) : slot.run
    let echo = direct,
      awake = true,
      auto = false,
      earned = !!ctx.receipt
    let scenes,
      actor,
      sceneKey,
      portrait,
      timer,
      ringing = false,
      tips = false
    const q = (s) => root.querySelector(s)
    const canSpecial = () => {
      const bond = st.bonds?.[id] || 0, cleared = chapterCount()
      return globalThis.StarportRules?.('story.special', { bond, cleared }) ?? (bond >= 12 || cleared >= 2)
    }
    const stars = progress(st, id)
    root.classList.add('ah')
    root.dataset.person = id
    root.style.setProperty('--ah-light', ctx.tones[id])
    root.innerHTML = `<div class="ah-scene"></div><div class="partnerArt"></div><div class="ah-shade"></div>
      <div class="ah-top">
        <div class="ah-lead">${smallIcon('back', direct ? '返回长廊' : '返回大厅', 'home', '')}<h1>${stars.title}</h1></div>
        <nav aria-label="邀约工具">
          ${smallIcon('book', '夜间手账', 'journal', '手账')}
          ${smallIcon('heart', '触碰提示', 'tips', '互动')}
          ${smallIcon('play', '自动阅读', 'auto', '自动')}
          ${smallIcon('more', '快进至选择', 'skip', '快进')}
          ${smallIcon('eye', '隐藏界面', 'focus', '')}
        </nav>
      </div>
      <article class="ah-sheet"></article>
      ${keyButton(icon('eye', 18) + ' 返回剧情', 'focus', '', 'class="ah-return"')}
      <dialog class="ah-diary" aria-label="夜间手账"></dialog>`
    const page = q('.ah-sheet'),
      topNav = q('.ah-top'),
      diary = q('.ah-diary')
    let diaryReturn = null
    const setDiaryInert = (on) => {
      topNav.inert = page.inert = on
    }
    const btn = (a) => q('[data-ah="' + a + '"]')
    function stopChimes() {
      if (ringing) sfx('tideStop')
      ringing = false
    }
    function chime(notes) {
      ringing = true
      sfx(notes.length === 1 ? 'tide' + notes[0] : 'tideDemo' + run.a)
    }
    function stopAuto() {
      clearTimeout(timer)
      auto = false
      btn('auto').innerHTML = icon('play', 18) + '<span>自动</span>'
      btn('auto').setAttribute('aria-pressed', 'false')
    }
    function showSpots() {
      q('.touch-plane')?.classList.toggle('show-spots', tips)
      btn('tips').setAttribute('aria-pressed', String(tips))
    }
    function react() {
      stopAuto()
      if (!echo && run.chapter < 2 && !run.touch) {
        run.touch = [run.chapter, run.line]
        btn('tips').classList.add('ah-remembered')
        btn('tips').title = name + '记住了这次互动'
        save()
      }
    }
    function drawArt() {
      if (portrait !== run.look) {
        actor?.dispose()
        portrait = run.look
        root.dataset.look = portrait
        q('.partnerArt').innerHTML = Wardrobe.picture(asset, id, portrait)
        actor = window.Companion.mount(root, { asset, id, key: portrait, name, sfx, scope: 'read', onReact: react })
        showSpots()
      }
      btn('tips').classList.toggle('ah-remembered', !!run.touch)
      btn('tips').title = run.touch ? name + '记住了这次互动' : '触碰提示'
      const key = run.chapter + '-' + (run.chapter === 3 ? run.b : run.a)
      if (sceneKey !== key) {
        q('.ah-scene').innerHTML = window.afterhoursScene(id, run.chapter, run.b)
        sceneKey = key
      }
    }
    function current() {
      return scenes[run.chapter]
    }
    const atEdge = () => run.line === current().lines.length - 1
    function choices(ch) {
      if (ch.choices === 'game') return trial(id, run)
      return (
        '<div class="ah-picks">' +
        ch.choices
          .map((option, n) => {
            const collected = run.chapter === 2 && slot.album[n]
            const sealed = n === 2 && !canSpecial()
            const text = sealed
              ? '<small>战役 ' + chapterCount() + '/2 关或好感 ' + (st.bonds?.[id] || 0) + '/12 解锁</small>'
              : ''
            return keyButton(
              `<i>${pad(n + 1)}</i><span>${option}${text}</span>${icon(sealed ? 'lock' : collected ? 'check' : n === 2 ? 'star' : 'next', 19)}`,
              'answer',
              n,
              sealed ? 'disabled' : ''
            )
          })
          .join('') +
        '</div>'
      )
    }
    function summary() {
      const [title, gift, line] = gifts[id][run.b]
      const { seen, total } = progress(st, id)
      return `<div class="ah-souvenir">
        <div class="ah-location">${icon('date', 19)} ${name} · 结局 ${seen} / ${total}</div>
        <h2>${title}</h2><h3>${icon('gift', 18)} ${gift} <small>${earned ? '首次收录　好感 +6' : '已收藏'}</small></h3>
        <p>「${line}」</p>
        <div class="ah-tools">
          ${keyButton(icon('rewind', 17) + ' 换个回答', 'fork')}
          ${keyButton(icon('book', 17) + ' 我的收藏', 'album')}
          ${keyButton('重新赴约', 'restart')}
          ${keyButton('返回大厅', 'home')}
        </div></div>`
    }
    function render() {
      clearTimeout(timer)
      scenes = tales[id](run, st.quiet)
      drawArt()
      const ch = current()
      run.line = Math.min(run.line, ch.lines.length - 1)
      const [speaker, text] = part(ch.lines[run.line], name)
      const prompt = atEdge() && ch.choices && !echo
      if (prompt || run.done || (atEdge() && !ch.choices)) stopAuto()
      page.classList.toggle('ah-prompt', !!prompt)
      page.classList.toggle('ah-end', run.done)
      btn('skip').disabled = !!prompt || run.done
      btn('auto').disabled = !!prompt || run.done || (!ch.choices && atEdge())
      const replay = echo
        ? `<div class="ah-echo">收藏重温　·　${name} ${keyButton(icon('back', 17) + ' ' + exitLabel, 'resume')}</div>`
        : ''
      const next = prompt ? '请选择' : atEdge() && !ch.choices ? (echo ? exitLabel : '收录结局') : '继续'
      const caption =
        echo && atEdge() && ch.choices
          ? '<p class="ah-answer">' +
            (ch.choices === 'game'
              ? gameNames[id] + (run.play.help ? ' · 一起完成' : ' · 独自完成')
              : '你　·　' + ch.choices[run.chapter === 0 ? run.a : run.b]) +
            '</p>'
          : ''
      page.innerHTML = run.done
        ? summary()
        : `${replay}
        <div class="ah-location">${icon('pin', 17)} ${ch.place} <i></i> ${ch.time}</div>
        <h2>${ch.title}</h2>
        <div class="ah-talk">
          <div class="ah-byline"><strong>${icon(['', 'moon', 'water', 'wind'][id], 19)} ${speaker}</strong>
            <small><span class="ah-milestones" aria-hidden="true">${scenes.map((_, i) =>
              `<i class="${i < run.chapter ? 'past' : i === run.chapter ? 'here' : ''}"></i>`).join('')}</span>
              ${pad(run.chapter + 1)}　/　${pad(scenes.length)}</small></div>
          ${keyButton('<span aria-live="polite">' + text + '</span>', 'next', '', `class="ah-text" ${prompt ? 'disabled' : ''}`)}
          ${caption}
          <div class="ah-step" style="--line-progress:${100 * (run.line + 1) / ch.lines.length}%">
            ${keyButton(icon('back', 16) + ' 上一句', 'prev', '', !run.chapter && !run.line ? 'disabled' : '')}
            <small>${run.line + 1} / ${ch.lines.length}</small>
            ${keyButton(next + icon('next', 16), 'next', '', prompt ? 'disabled' : '')}
          </div>
        </div>
        ${prompt ? choices(ch) : ''}`
      page.scrollTop = 0
      actor.say(!run.done && speaker === name ? text : '')
      if (auto)
        timer = setTimeout(
          () => {
            if (awake && !document.hidden) advance()
            else if (awake) stopAuto()
          },
          Math.min(7000, 1590 + text.length * 93)
        )
      if (!echo) save()
    }
    function jump(chapter, line) {
      run.chapter = chapter
      run.line = line
      if (!echo && chapter <= 1) {
        run.play = newPlay()
        const [turn, pos] = run.touch || []
        if (chapter < turn || (turn === chapter && line < pos)) run.touch = null
      }
      run.done = false
      earned = false
      render()
    }
    function closeDiary(restore = true) {
      if (!restore) diaryReturn = null
      setDiaryInert(false)
      const wasOpen = diary.open
      if (wasOpen) diary.close()
      const backEl = diaryReturn
      diaryReturn = null
      if (restore && wasOpen && awake && backEl?.isConnected) backEl.focus?.({ preventScroll: true })
    }
    function resume() {
      closeDiary(false)
      if (direct) return leave()
      run = slot.run
      echo = false
      earned = false
      render()
    }
    function finish() {
      if (echo) return resume()
      const known = !!slot.album[run.b]
      const gain = globalThis.StarportRules?.('story.night', { known }) ?? (known ? 0 : 6)
      const existed = gain === 0
      run.done = true
      slot.latest = run.b
      if (!existed) {
        slot.album[run.b] = { ...run, play: { ...run.play }, done: false }
        earned = true
        bond(id, gain)
        sfx('win')
      }
      render()
      if (!existed) ctx.coda?.()
    }
    function advance() {
      if (run.done) return
      if (!atEdge()) {
        run.line++
        return render()
      }
      if (!current().choices) return finish()
      if (echo) jump(run.chapter + 1, 0)
    }
    function showDiary(tab) {
      stopAuto()
      const active = tab || 'log'
      const content =
        active === 'album'
          ? gifts[id]
              .map(([title, item, letter], i) => {
                const saved = slot.album[i]
                return saved
                  ? keyButton(
                      `<small>${pad(i + 1)}　·　${item}　·　${Wardrobe.catalog[id][saved.look].name}</small>
              <strong>${title} ${icon('play', 15)}</strong><span>${letter}</span>`,
                      'watch',
                      i
                    )
                  : `<div><small>${pad(i + 1)}　·　${icon('lock', 15)} 未收录</small>
            <span>${i === 2 && !canSpecial() ? '战役通关 2 关或好感达到 12' : '在第三幕选择第 ' + (i + 1) + ' 个回答'}</span></div>`
              })
              .join('')
          : scenes
              .slice(0, run.chapter + 1)
              .map((ch, j) => {
                const lines = ch.lines.slice(0, j === run.chapter ? run.line + 1 : ch.lines.length)
                return `<h3>${ch.time}　${ch.title}</h3>
            ${lines
              .map((line, i) => {
                const [who, t] = part(line, name)
                const memory =
                  run.touch?.[0] === j && run.touch[1] === i
                    ? '<small class="ah-mark">' + icon('heart', 13) + ' 她记住了这次互动</small>'
                    : ''
                return keyButton(
                  '<b>' + who + '</b><span>' + t + memory + '</span>' + icon('rewind', 15),
                  'jump',
                  j + '-' + i
                )
              })
              .join('')}
            ${
              j < run.chapter
                ? '<p>◇　' + (ch.choices === 'game' ? gameNames[id] : ch.choices[j === 0 ? run.a : run.b]) + '</p>'
                : ''
            }`
              })
              .join('')
      const { seen, total } = progress(st, id)
      const tools = echo ? keyButton(exitLabel, 'resume') : keyButton('从头赴约', 'confirm')
      diary.innerHTML = `<div class="ah-tabs">
        ${keyButton('回溯', 'journal', '', 'aria-pressed="' + (active === 'log') + '"')}
        ${keyButton('收藏 ' + seen + '/' + total, 'album', '', 'aria-pressed="' + (active === 'album') + '"')}
        ${smallIcon('close', '关闭手账', 'close', '')}
      </div><div class="ah-list ah-${active}">${content}</div>
      <div class="ah-foot"><span>${active === 'album' ? '重温不改变进度' : echo ? '点选对白，在收藏中跳转' : '点选对白回溯，保留收藏'}</span>${tools}</div>`
      if (!diary.open) {
        diaryReturn = document.activeElement
        setDiaryInert(true)
        diary.showModal()
      }
      if (active === 'log') diary.querySelector('.ah-list').scrollTop = 1e6
    }
    function action(act, val) {
      if (act !== 'auto' && act !== 'next') stopAuto()
      if (act !== 'try' || val === 'help') stopChimes()
      switch (act) {
        case 'home':
          return leave()
        case 'journal':
          return showDiary('log')
        case 'album':
          return showDiary('album')
        case 'close':
          return closeDiary()
        case 'prev':
          if (run.line) return jump(run.chapter, run.line - 1)
          if (run.chapter) return jump(run.chapter - 1, scenes[run.chapter - 1].lines.length - 1)
          break
        case 'next':
          return advance()
        case 'answer':
          if (echo || !atEdge() || !current().choices?.[val] || (+val === 2 && !canSpecial())) return
          if (run.chapter === 0) run.a = +val
          else run.b = +val
          sfx('magic')
          return jump(run.chapter + 1, 0)
        case 'try': {
          if (echo || !atEdge() || current().choices !== 'game') return
          if (completeTrial(id, run, val, chime)) {
            if (id !== 2 || run.play.help) sfx('magic')
            return jump(2, 0)
          }
          if (val !== 'listen') save()
          q('.ah-trial').outerHTML = trial(id, run, val === 'listen')
          if (id === 1 && (Number(val) === 1 || Number(val) === -1) && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
            const gap = (starTarget(run) - run.play.step + 8) % 8
            const to = -45 * gap, from = to - Number(val) * 45
            q('.ah-rotor')?.animate?.([{ transform: 'rotate(' + from + 'deg)' }, { transform: 'rotate(' + to + 'deg)' }], {
              duration: 210,
              easing: 'cubic-bezier(.22,.9,.32,1)',
            })
          }
          return
        }
        case 'fork':
          return jump(2, scenes[2].lines.length - 1)
        case 'skip':
          if (!echo || run.chapter === 3) run.line = current().lines.length - 1
          else return jump(3, 0)
          return render()
        case 'jump':
          closeDiary(false)
          return jump(...val.split('-').map(Number))
        case 'tips':
          tips = !tips
          return showSpots()
        case 'focus':
          root.classList.toggle('ah-focused')
          return
        case 'confirm':
          if (run.done || (!run.chapter && !run.line)) return action('restart')
          diary.innerHTML = `<div class="ah-confirm"><h3>重新赴约？</h3><p>将按大厅里的装扮和最新私笺重新开始，替换本次阅读进度。已收藏的结局会保留。</p>
            <div class="ah-tools">${keyButton('继续阅读', 'close')}${keyButton('从头赴约', 'restart')}</div></div>`
          return
        case 'restart':
          slot.run = fresh(st, id)
          return resume()
        case 'watch':
          if (!slot.album[val]) return
          closeDiary(false)
          echo = true
          run = replayRun(slot.album[val], 0)
          return jump(0, 0)
        case 'resume':
          return resume()
        case 'auto':
          if (auto) return stopAuto()
          auto = true
          btn('auto').innerHTML = icon('pause', 18) + '<span>暂停</span>'
          btn('auto').setAttribute('aria-pressed', 'true')
          return render()
      }
    }
    function keydown(e) {
      if (e.altKey || e.metaKey || e.ctrlKey || e.isComposing || diary.open || e.repeat) return
      if (e.key === 'Escape') {
        e.preventDefault()
        return action(root.classList.contains('ah-focused') ? 'focus' : 'home')
      }
      if (root.classList.contains('ah-focused')) {
        if (e.key === ' ' || e.key === 'Enter' || e.key === 'h' || e.key === 'H') {
          e.preventDefault()
          action('focus')
        }
        return
      }
      if (e.key === 'l' || e.key === 'L') { e.preventDefault(); return action('journal') }
      if (e.key === 'a' || e.key === 'A') { e.preventDefault(); return action('auto') }
      if (e.key === 'h' || e.key === 'H') { e.preventDefault(); return action('focus') }
      const inGame = !echo && !run.done && atEdge() && current().choices === 'game'
      if (inGame) {
        if (id === 1 && (e.key === 'ArrowLeft' || e.key === 'ArrowRight' || e.key === '1' || e.key === '2')) {
          e.preventDefault()
          return action('try', e.key === 'ArrowLeft' || e.key === '1' ? -1 : 1)
        }
        if (id === 2 && (e.key === 'd' || e.key === 'D' || e.key === '0' || e.key === 'r' || e.key === 'R')) {
          e.preventDefault()
          return action('try', 'listen')
        }
        if (id !== 1 && /^[1-3]$/.test(e.key)) {
          const idx = Number(e.key) - 1
          if (id === 2 || !(run.play.wrong & (1 << idx))) {
            e.preventDefault()
            return action('try', idx)
          }
        }
        if (e.key === 'Backspace') {
          e.preventDefault()
          return action('prev')
        }
        return
      }
      if (/^[1-3]$/.test(e.key)) {
        if (!echo && !run.done && atEdge() && Array.isArray(current().choices)) {
          const idx = Number(e.key) - 1
          if (current().choices[idx] && (idx !== 2 || canSpecial())) {
            e.preventDefault()
            return action('answer', idx)
          }
        }
      } else if ((e.key === 'ArrowLeft' || e.key === 'Backspace') && !run.done) {
        e.preventDefault()
        action('prev')
      } else if (
        e.key === 'ArrowRight' ||
        ((e.key === ' ' || e.key === 'Enter') && !e.target?.matches?.('button:focus-visible'))
      ) {
        e.preventDefault()
        advance()
      }
    }
    function clicked(e) {
      const b = e.target.closest('button[data-ah]')
      if (b && !b.disabled) action(b.dataset.ah, b.dataset.val)
    }
    render()
    const onDiaryClose = () => {
      setDiaryInert(false)
      const backEl = diaryReturn
      diaryReturn = null
      if (awake && backEl?.isConnected) backEl.focus?.({ preventScroll: true })
    }
    diary.addEventListener('close', onDiaryClose)
    root.addEventListener('click', clicked)
    document.addEventListener('keydown', keydown)
    return () => {
      awake = false
      clearTimeout(timer)
      closeDiary(false)
      diary.removeEventListener('close', onDiaryClose)
      actor?.dispose()
      stopChimes()
      document.removeEventListener('keydown', keydown)
      root.removeEventListener('click', clicked)
    }
  }
  window.Afterhours = { mount, progress, keepsakes }
})()
