/** Battle frames are earned cosmetics. This module has no access to a store,
 * the combat controller or any draw operation. Each etching fits a 32×32
 * corner with its point at the top left. */
interface Tincture {
  title:string
  motif:string
  shade:string
  shine:string
  caption:string
  short:string
  memory:string
}
const frames:Readonly<Record<number,Tincture>> = {
  5: {
    title:'灯火金翅', shade:'#cc4e43', shine:'#ffdf8c',
    motif:'M3 21Q5 4 21 3C20 9 16 13 10 13Q12 16 5 23ZM7 13L16 6M5 18L8 15M16 3L27 1M2 12L1 29',
    caption:'携蓄势出牌，攻击穿盾', short:'蓄势穿盾',
    memory:'紫弦把金翅夹进你手里的牌册。「这回等它飞走，再熄灯。」',
  },
  10: {
    title:'海沫垂珠', shade:'#148999', shine:'#a3fff3',
    motif:'M2 24Q4 8 18 6Q22 5 26 3M2 12Q5 3 12 2M9 10Q15 9 15 15Q9 15 9 10ZM3 20C12 15 11 24 3 20ZM18 4C16 12 24 9 18 4Z',
    caption:'治疗超过生命上限的部分转为护盾', short:'溢疗成盾',
    memory:'璃歌把一滴海水封在珠子里。「明年在这儿见。到时候，我们把它还给海。」',
  },
  15: {
    title:'逐风金翎', shade:'#287f70', shine:'#deffd0',
    motif:'M3 23L5 10L22 3L16 8L23 6L15 12L10 12L12 14L5 18M3 26L7 16L16 8M2 15L2 2L25 2',
    caption:'连携时，获得与新蓄势等量的护盾', short:'连携借盾',
    memory:'绯雪把金翎塞进信封，刚一转身，又折回来添了几字。「最后一行，等我走了再看。」',
  },
  20: {
    title:'月相棱镜', shade:'#734fc6', shine:'#f3c7ff',
    motif:'M2 22L2 8L8 2L22 2L13 6L6 13ZM7 15L15 7L15 15ZM10 14L14 10M1 26L3 29M26 1L29 3',
    caption:'两张牌同元素时，互换本拍总护盾', short:'同色换盾',
    memory:'镜里的人先伸出手。你握住紫弦的手指，发现她掌心也有刚刚画上的那颗星。',
  },
  25: {
    title:'昼庭冠冕', shade:'#b5762c', shine:'#fff2a8',
    motif:'M2 23L3 5L7 10L5 3L23 2L14 6L17 9L9 9L9 17L6 14ZM15 3L19 7L22 3M3 15L7 19L3 22M10 13L13 10L16 16Z',
    caption:'打出自带护盾的牌可抵挡穿盾', short:'盾牌封穿',
    memory:'夕阳终于落下。璃歌摘下冠冕，放在空盔甲的手里，替它合上了指节。',
  },
  30: {
    title:'星渊龙鳞', shade:'#994461', shine:'#ffc5db',
    motif:'M4 20Q13 16 10 9Q18 13 20 4L11 2L2 11ZM3 15L8 11M15 3L11 8M2 19Q1 27 9 22L7 17M17 7L22 9Q27 1 19 2M12 12L17 13L13 17Z',
    caption:'跟出对手上张元素，拍末星能回满', short:'跟牌满能',
    memory:'绯雪数了三遍星星，还是多出一颗。她把那颗星收进你的衣袋，和你约好一起回港。',
  },
}
function describe(id:number) { return frames[id] }
function tint(id:number) {
  const f=frames[id]
  return f?`--foil:${f.shade};--shine:${f.shine}`:''
}
function frame(id:number):string {
  const f=frames[id]
  if(!f)return ''
  const corner = `<svg viewBox="0 0 32 32" aria-hidden="true" fill="var(--foil)" stroke="var(--shine)" stroke-width="1.55" stroke-linejoin="round" stroke-linecap="round"><path d="${f.motif}"/><path fill="var(--shine)" stroke="none" d="M5 0L6 4L10 5L6 6L5 10L4 6L0 5L4 4Z"/></svg>`
  return `<i class="lt-foil" style="${tint(id)}" aria-hidden="true">${corner.repeat(4)}</i>`
}
export const trophies=Object.freeze({describe,tint,frame})

