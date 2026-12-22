// The album is a view over existing progress. Unlocks are also attainable
// through combat and never add attack, affect pity or require extra save flags.
interface Edition {
  owned:boolean; trained:boolean; copies:number; level:number; crowned?:boolean
}
interface Card extends Edition {
  id:number; name:string; full:string; rank:string; color:string; photo:string; steel:string
}
interface Note {
  title:string; place:string; body:string; doodle:string;
  replies: readonly [readonly [string,string],readonly [string,string]]
}
const notes:Readonly<Record<number,Note>>={
  1:{
    title:'箭靶背面',place:'北塔 · 十一点五分',
    body:'下午那支偏了三寸的箭，是我故意射歪的。你从身后握住我的手，教我怎么瞄。明天我大概还会偏。',
    doodle:'M6 23 Q11 5 20 7 Q13 15 22 19 T38 12 Q36 28 19 25 Q12 24 15 17 M9 25L51 4 L47 11 M51 4L42 4 M7 20L4 27L12 26',
    replies:[
      ['明天改教你闭眼射。','好。你把眼睛闭上，剩下的我来教。'],
      ['你教过我，风往左偏。','那就赖风吧。别说破，我很喜欢你靠过来那一下。'],
    ],
  },
  2:{
    title:'潮水的休止符',place:'旧剧场 · 退潮前',
    body:'你牵我的时候，我唱漏了一拍。台下只有你，幸好。可是这段曲子我又唱了七次，每一次都在那儿停下来。',
    doodle:'M2 20 Q8 12 14 20T26 20T38 20T52 18 M8 26 Q14 20 20 25T35 25 M25 18V5L42 2V13 Q31 11 36 16Q41 19 42 13 M25 18Q15 14 17 20 Q23 24 25 18',
    replies:[
      ['那一拍留给我和声。','可以，但你得坐近一点。我想听见你换气。'],
      ['我再牵你一次试试？','这一次，从前奏开始就不许放开。'],
    ],
  },
  3:{
    title:'狐狸的借条',place:'神社 · 最后一盏灯',
    body:'借走你的外套一件，纽扣两颗，口袋里一张写着我名字的纸。衣服洗好会还。纸我想留下，你开个价？',
    doodle:'M5 4Q15 5 20 11L33 10Q37 5 47 3L43 17L48 19Q34 22 27 29Q20 22 4 20L9 16Z M14 16L20 18 M39 15L33 18 M24 22L28 22L26 24Z',
    replies:[
      ['再借我一个晚上。','成交。可你要迟到，我就把晚上的约改成明早一起看日出。'],
      ['翻到背面看看。','“别让她淋雨。”……笨蛋，下回把两个人的名字都写上。'],
    ],
  },
  4:{
    title:'女王逃席记',place:'夜市 · 第七个摊位',
    body:'庆典上每个人都问我明年的打算。只有你问我，串烧要辣的还是甜的。那两串我都吃完了。下一摊你想去哪儿？',
    doodle:'M4 7L13 24Q26 28 43 22L48 4L34 15L25 3L18 16Z M12 20Q24 23 44 18 M25 11L22 16L26 19L29 15Z',
    replies:[
      ['去套一顶玻璃王冠。','可别套中。好不容易才有人不叫我陛下。'],
      ['桥下有卖冰的。','多拿把勺子。这个要求，你总能听懂吧？'],
    ],
  },
  5:{
    title:'第一场雨',place:'莲庭 · 舞会散场',
    body:'我把名贵的鞋藏到了长椅底下。庭院里的石板凉得刚好。你要也敢脱了鞋，我就告诉你第一次见你时在想什么。',
    doodle:'M25 27Q12 11 26 2Q39 14 25 27 M24 26Q9 25 8 8Q23 11 25 26 M26 26Q40 11 45 8Q45 24 26 26 M6 19L2 14Q2 30 25 27Q50 30 52 14L45 18',
    replies:[
      ['我早就光脚了。','第一次见你我就在想，终于有人肯陪我把规矩放一边了。'],
      ['先让我扶着你。','是这只手。那天你隔着手套扶我下车，我很想知道它有多暖。'],
    ],
  },
  6:{
    title:'改了三遍的星图',place:'书房 · 凌晨两点',
    body:'我算错了。明晚没有流星。我已经挑好屋顶、带了毯子，还练了好几次怎么借着许愿，告诉你我喜欢你。',
    doodle:'M3 25Q14 28 35 11M6 21Q14 20 25 10M29 11L35 8L36 1L41 7L50 5L45 12L49 19L39 16L34 22L35 14ZM11 8L19 4M22 26L30 20',
    replies:[
      ['好像已经听见了。','那你明晚还来吗？这句我还没练好，想当面再说一次。'],
      ['我多带一条毯子。','我算过屋顶的宽度，只够铺一条。这个数我没有算错。'],
    ],
  },
  7:{
    title:'屋脊晚餐',place:'东市 · 风向转南',
    body:'今天我从珠宝商的窗外经过，没忍住，拿了一件东西。先别皱眉头。是他贴在玻璃上的那张招租启事，顶楼，阳台朝海。',
    doodle:'M3 26Q8 15 19 10Q31 5 49 3L40 12L31 13L36 15L26 21L16 21L18 23L8 23 M4 28Q13 17 39 8',
    replies:[
      ['有两个人的钥匙吗？','房东只配了一把。另一把，你猜我用了几秒？'],
      ['阳台可以养花。','那我把通往屋顶的绳索挪一下。你喜欢茉莉，对吧？'],
    ],
  },
  8:{
    title:'骑士守则附页',place:'西城门 · 换岗后',
    body:'第一条，执勤时不要分心。第二条，面包店门口等你的那个人，也许正藏着两块蛋糕。第三条，今天我先违反了第一条。',
    doodle:'M9 5Q24 9 26 2Q30 9 43 5Q44 22 26 28Q7 21 9 5 M25 22Q13 15 18 11Q23 8 26 14Q30 8 34 12Q38 16 25 22',
    replies:[
      ['罚你分我大一点的。','本来就是给你的。小的那块，才是拿来试味道的。'],
      ['现在已经下班了。','是啊。那我能不能牵着你的手走回去？我把手甲摘了。'],
    ],
  },
}
function tier(p:Edition) {
  const {owned, trained, copies, level, crowned} = p
  const unlocked = globalThis.StarportRules?.('summon.tier', {owned, trained, copies, level, crowned})
  if(unlocked===0 || unlocked===1 || unlocked===2)return unlocked
  if(!p.owned)return 0
  if(p.crowned||p.copies>=3||p.trained&&p.level>=2)return 2
  return p.copies>=1||p.trained ? 1 : 0
}
function stamp(path:string) {
  return `<svg class="tc-sign" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.4"
    stroke-linecap="round" stroke-linejoin="round" viewBox="0 0 55 31"><path pathLength="1" d="${path}"/></svg>`
}
const chapter=['契约原画','星箔小笺','签绘回信']
function render(p:Card,asset:(key:string)=>string,from:number){
  const n=tier(p), note=notes[p.id]!
  const back=n?`<span class="tc-letter">
    <small>${note.place}</small><strong>${note.title}</strong>
    <span>${note.body}</span><em>${n===2?stamp(note.doodle):''}${p.name}</em>
  </span>`:''
  const message=!p.owned?'结契后可以收藏这张卡。':n===0?'重复结契 1 次，或提升角色等级与亲密历练，解锁星箔卡面与背面小笺。':
    n===1?'重复结契满 3 次，或历练达到 Lv.2 及以上，即可解锁专属签绘与私密回信。':
      p.crowned?'这是与她深入结契后收到的专属签绘。翻到背面，回她一句。':'轻触卡面读她写的小笺，试着回她一句。'
  const exit=from===-1?'G.close()':`G.info(${p.id},${from})`
  return `<div class="tc-album" data-tier="${n}" style="--c:${p.color};--rim:url('${asset('edge-'+p.rank.toLowerCase()+'.webp')}');--cover:url('${asset('back.webp')}')">
    <div class="tc-camera">
      <button type="button" class="tc-sheet" aria-label="${n?'翻到背面':'查看原画'}" data-tc="${n?'flip':'plain'}">
        <span class="tc-rotation">
          <span class="tc-front"><img src="${p.photo}" alt="${p.full}"><i></i>
            <strong><small>${p.rank}</small>${p.full}</strong>${n===2?stamp(note.doodle):''}
          </span>
          ${n?'<span class="tc-back">'+back+'</span>':''}
        </span>
      </button>
    </div>
    <div class="tc-copy">
      <div class="tc-deck"><img alt="" src="${p.steel}"><span>NO. 0${p.id}<b>${chapter[n]}</b></span></div>
      <div class="tc-progress"><span>${p.owned?'重复结契 '+p.copies+' 次':'未结契'}</span><span>${p.trained?'历练已达成':'契约历练中'} · Lv.${p.level}</span></div>
      <div class="tc-note">${message}</div>
      <div class="tc-script" aria-live="polite"></div>
      <div class="tc-footer">
        ${n?'<button class="ctl gold" data-tc="flip">读小笺</button>':''}
        <button class="ctl" data-tc="plain">看原画</button>
        <button class="ctl" onclick="${exit}">${from===-1?'返回抽卡':'返回详情'}</button>
      </div>
    </div>
  </div>`
}
function mount(root:HTMLElement,p:Card,sound:(v:string)=>void){
  const n=tier(p), note=notes[p.id]!
  const sheet=root.querySelector<HTMLButtonElement>('.tc-sheet')!
  const script=root.querySelector<HTMLElement>('.tc-script')!
  const button=(key:string)=>root.querySelector<HTMLButtonElement>('.tc-footer [data-tc="'+key+'"]')!
  let flipped=false, plain=false, answer=-1
  function show(){
    root.classList.toggle('tc-turned',flipped)
    root.classList.toggle('tc-plain',plain)
    button('plain').textContent=plain?'显示卡框':'看原画'
    if(n)button('flip').textContent=flipped?'翻回正面':'读小笺'
    sheet.setAttribute('aria-label',flipped?'查看卡面':n?'翻到背面':plain?'还原卡面':'查看原画')
    root.querySelector('.tc-front')?.setAttribute('aria-hidden',String(flipped))
    root.querySelector('.tc-back')?.setAttribute('aria-hidden',String(!flipped))
    root.querySelector<HTMLElement>('.tc-note')!.hidden=flipped&&n===2
    if(!flipped||n!==2){script.innerHTML='';return}
    const row=note.replies[answer]
    script.innerHTML=row?
      `<small>${row[0]}</small><blockquote>「${row[1]}」</blockquote><button data-tc="retry">换一句回她</button>`:
      `<span>给${p.name}回一句</span>${note.replies.map(([reply],i)=>`<button data-tc="answer-${i}">${reply}</button>`).join('')}`
  }
  function click(e:MouseEvent) {
    const b=(e.target as Element).closest<HTMLElement>('[data-tc]')
    if(!b||!root.contains(b))return
    const cmd=b.dataset.tc
    if(cmd==='flip'&&n){flipped=!flipped;plain=false}
    else if(cmd==='plain'){plain=!plain;flipped=false}
    else if(cmd==='retry')answer=-1
    else if(n===2&&flipped&&(cmd==='answer-0'||cmd==='answer-1'))answer=Number(cmd.slice(-1))
    else return
    sound(cmd?.startsWith('answer')?'magic':'page')
    centre()
    show()
    if(!b.isConnected)script.querySelector('button')?.focus({preventScroll:true})
  }
  function centre(){
    sheet.style.cssText=''
  }
  function move(e:PointerEvent){
    if(flipped||plain||e.pointerType==='touch'||!n)return
    if(globalThis.window?.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return
    const box=(sheet.parentElement!).getBoundingClientRect()
    const x=(e.clientX-box.left)/box.width-.5,y=(e.clientY-box.top)/box.height-.5
    sheet.style.cssText=`--ty:${x*16}deg;--tx:${-y*13}deg;--sx:${50+x*84}%;--sy:${50+y*84}%`
  }
  function onKey(e:KeyboardEvent){
    if(e.altKey||e.ctrlKey||e.metaKey||e.isComposing||e.repeat)return
    if(root.isConnected===false)return
    if((e.key==='f'||e.key==='F'||(e.key===' '&&!(e.target as Element)?.matches?.('button:focus-visible')))&&n){
      e.preventDefault()
      flipped=!flipped;plain=false
      sound('page');centre();show()
      return
    }
    if(e.key==='v'||e.key==='V'){
      e.preventDefault()
      plain=!plain;flipped=false
      sound('page');centre();show()
      return
    }
    if(n===2&&flipped){
      if(answer===-1&&(e.key==='1'||e.key==='2')){
        e.preventDefault()
        answer=Number(e.key)-1
        sound('magic');centre();show()
        script.querySelector('button')?.focus?.({preventScroll:true})
      }else if(answer!==-1&&(e.key==='r'||e.key==='R'||e.key==='Backspace')){
        e.preventDefault()
        answer=-1
        sound('page');centre();show()
        script.querySelector('button')?.focus?.({preventScroll:true})
      }
    }
  }
  show()
  root.addEventListener('click',click)
  sheet.addEventListener('pointermove',move)
  sheet.addEventListener('pointerleave',centre)
  globalThis.document?.addEventListener?.('keydown',onKey)
  return {dispose(){
    root.removeEventListener('click',click)
    sheet.removeEventListener('pointermove',move)
    sheet.removeEventListener('pointerleave',centre)
    globalThis.document?.removeEventListener?.('keydown',onKey)
  }}
}
export const collection={tier,render,mount}

