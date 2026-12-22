import type { Card } from './contracts'
import { cardface } from './cardface'
import { collection } from './collection'

type Icon = (id: string, size?: number) => string
interface Move extends Card { readonly desc: string }
interface Specialist {
  id: 'base' | 'echo' | 'vow' | 'arc' | 'bay'
  unlocked: boolean
  earned: boolean
  name: string
  card: Move
  requirement: string
}
interface Record {
  id: number
  name: string
  rank: 'UR' | 'SSR' | 'SR'
  element: string
  job: string
  age: number
  weapon: string
  desc: string
  quote: string
  skill: string
  color: string
  photo: string
  steel: string
  equipped: boolean
  owned: boolean
  trained: boolean
  level: number
  partial: number
  bond: number
  copies: number
  look: string
}
interface Profile extends Record {
  asset?: (key:string) => string
  busy: boolean
  reserve?: Move | null
  onReserve?: boolean
  moves: readonly Move[]
  role: string
  talent: null | { slot: number; selected: Specialist['id']; options: readonly Specialist[] }
}
const combat = (c: Move) => [c.attack ? '攻 ' + c.attack : '', c.shield ? '盾 ' + c.shield : '', c.heal ? '疗 ' + c.heal : ''].filter(Boolean).join('　')
const sigil = (id: number) => `<svg class="fc-compass" viewBox="-100 -100 200 200" aria-hidden="true" fill="none" stroke="currentColor">
  <circle r="92" stroke-dasharray="28 7 2 7"/><circle r="87" stroke-width=".6"/><circle r="83" stroke-dasharray="1 6"/>
  <g transform="rotate(${id * 21})"><rect x="-58" y="-58" width="116" height="116" opacity=".48"/><rect x="-58" y="-58" width="116" height="116" transform="rotate(45)" opacity=".48"/></g>
  ${Array.from({length:8},(_,i)=>`<path d="M0-98L2-90 8-87 2-84 0-75 -2-84 -8-87 -2-90Z" fill="currentColor" transform="rotate(${i * 45})"/>`).join('')}
</svg>`
function steel(p: Record) {
  return `<div class="fc-arm fc-arm-${p.id}">${sigil(p.id)}<img src="${p.steel}" alt=""></div>`
}
function shelf(list: Record[], arms: boolean, icon: Icon) {
  const progress = arms ? list.filter(p => p.trained).length : list.filter(p => p.owned).length
  const label = arms ? '试炼首胜' : '已结契'
  return `<div class="scroll fc-scroll"><div class="fc-shelf">
    <div class="fc-toolbar">
      <nav aria-label="切换图鉴">
        <button aria-pressed="${!arms}" onclick="G.gallery(0)">${icon('team',18)}伙伴</button>
        <button aria-pressed="${arms}" onclick="G.gallery(1)">${icon('blade',18)}兵装</button>
      </nav>
      <span>${label} <b>${progress}</b> / ${list.length}</span>
    </div>
    <div class="fc-grid${arms ? ' fc-weapons' : ''}">${list.map(p => {
      const status = arms ? (p.trained ? '已首胜' : '可试炼') : (p.owned ? 'Lv.'+p.level : '未结契')
      const tier=collection.tier(p)
      return `<button data-hero="${p.id}" class="fc-unit${p.owned ? ' fc-met' : ''}" onclick="G.info(${p.id},${arms ? 1 : 0})" style="--c:${p.color}">
        ${arms ? steel(p) : `<img class="fc-face" src="${p.photo}" alt="">`}
        <span class="fc-element">${p.element}</span>
        <span class="fc-state">${!arms && !p.owned ? icon('lock',14) : arms && p.trained ? icon('check',14) : ''}${status}</span>
        ${!arms&&tier?'<span class="tc-flag">'+(tier===2?'签绘':'星箔')+'</span>':''}
        <span class="fc-unit-title">
          ${arms ? `<b>${p.weapon}</b><em>${p.name} · ${p.skill}</em>` :
            `<b><i class="fc-${p.rank}">${p.rank}</i> ${p.name} ${p.equipped ? '<small>出战中</small>' : ''}</b><em>${p.job} ${p.owned ? '<span>'+icon('heart',14)+p.bond+'</span>' : ''}</em>`}
        </span>
      </button>`
    }).join('')}</div>
  </div></div>`
}
function about(p: Profile, icon: Icon) {
  return `<div class="fc-character">
    <div class="fc-class"><i class="fc-${p.rank}">${p.rank}</i> ${p.element} · ${p.job} <span>${p.age} 岁</span></div>
    <blockquote>「${p.quote}」</blockquote>
    ${p.look ? `<div class="fc-look">当前装扮　${p.look}</div>` : ''}
    <button class="fc-move" onclick="G.info(${p.id},1)">
      <img alt="" src="${p.steel}"><span><b>${p.weapon}　·　${p.skill}</b><small>${p.desc}</small></span>${icon('next',16)}
    </button>
    <div class="fc-xp"><b>Lv.${p.level}</b><span>经验　${p.partial} / 100</span><span>${icon('heart',15)} 好感 ${p.bond}</span></div>
    <div class="fc-track"><i style="width:${p.partial}%"></i></div>
    <div class="fc-traces"><span>${p.owned ? '重复契约 '+p.copies+' 次' : '未结契，可试用武器'}</span><span>${p.trained ? '试炼已首胜' : '试炼首胜赠 1 封契约信'}</span></div>
  </div>`
}
function badge(p: Profile, c: Move) {
  const key = cardface.art(c)
  const source = key && p.asset?.(key)
  return source ? `<img class="fc-skill" src="${source}" alt="">` : ''
}
function moves(p: Profile) {
  return `<div class="fc-loadout"><div class="fc-role">${p.role}</div>
    ${p.moves.map((c,i)=>`<div class="fc-row ${i===4?'fc-ultimate':''}">
      <em>${badge(p,c)}<i>${i===4?'绝':c.kind==='结契'?'契':p.reserve?.id===c.id?'援':c.element}</i></em>
      <div><b>${c.name}</b><small>${c.desc}</small></div>
      <strong>${combat(c)}</strong>
    </div>`).join('')}</div>`
}
function talents(p: Profile, icon: Icon) {
  const t = p.talent!
  return `<div class="fc-special">
    <div class="fc-role">${p.busy ? '远征进行中，本场结束后可更换。' : p.owned ? '挑一张放进第 '+(t.slot+1)+' 个牌位，下一场远征生效。' : '可以先预览效果，与她结契后可装备。'}</div>
    ${t.options.map(o=>{
      const chosen = t.selected === o.id
      const action = !o.unlocked ? icon('lock',15)+'未解锁' : chosen ? icon('check',16)+'已装备' : p.owned&&!p.busy ? '装备' : '已解锁'
      return `<button class="fc-tech" aria-pressed="${chosen}" ${chosen||!p.owned||p.busy||!o.unlocked?'disabled':''} onclick="G.equipTech(${p.id},'${o.id}')">
        ${badge(p,o.card)}<span><b>${o.name} · ${o.card.name}</b><em>${combat(o.card)}</em><small>${o.card.desc}</small>
        ${!o.unlocked?'<small>'+o.requirement+'</small>':o.id==='base'?'':'<small>'+(o.earned?'首胜奖励已领':'首次打出并获胜，好感 +2')+'</small>'}</span>
        <strong>${action}</strong></button>`
    }).join('')}</div>`
}
function profile(p: Profile, page: number, icon: Icon) {
  const tabs = p.talent ? ['档案','兵装','专属牌'] : ['档案','兵装']
  const link = (s: string, fn: string, hot = false) => `<button class="ctl${hot?' gold':''}" onclick="${fn}">${s}</button>`
  const book = page===1
  const edition=collection.tier(p)
  const caption=edition===2?'签绘回信':edition===1?'星箔小笺':'查看原画'
  return `<div class="fc-profile" style="--c:${p.color}">
    <button aria-label="${book ? '放大兵装' : '放大卡面 · '+caption}" class="fc-picture ${book?'fc-gear':''}" onclick="G.card(${p.id},${page})">
      ${book?steel(p):`<img class="fc-face" src="${p.photo}" alt="">`}
      <span>${book?p.weapon:caption}</span>${icon('full',19)}
    </button>
    <div class="fc-detail">
      <nav aria-label="伙伴资料">${tabs.map((label,i)=>`<button aria-pressed="${i===page}" onclick="G.info(${p.id},${i})">${label}</button>`).join('')}</nav>
      <div class="fc-leaf">${page===0?about(p,icon):book?moves(p):talents(p,icon)}</div>
      <div class="fc-actions">
        ${page!==2?link('武器试炼',`G.practice(${p.id},'gallery')`,book):''}
        ${p.owned ? link(p.busy?'继续远征':'上阵编队',p.busy?'G.frontier()':`G.frontier(${p.id})`,!book) : link('前往召唤','G.summon()',!book)}
        ${p.reserve && !p.busy ? link(p.onReserve?'援护中':'援护牌',`G.frontier(0,0,false,${p.id})`) : ''}
        ${page===2 && p.talent?.options.some(o=>o.id==='echo'&&!o.unlocked) ? link('私密邀约',`G.cardDate(${p.id})`) :
          p.id<=3 && !book ? link('去赴约',`G.start(${p.id})`) : ''}
        ${p.id<=3 && !page ? link(icon('coat',18)+'衣橱',`G.closet(${p.id})`):''}
      </div>
    </div>
  </div>`
}
interface Token {
  id: number
  name: string
  skill: string
  story: string
  place: string
  card: Move
}
interface Reward {
  selected: boolean
  slot: number
  busy: boolean
  owner: string
  image: string
  before: Move
  token: Token
  deck: string
}
function keepsake(reward: Reward, icon: Icon) {
  const { selected, slot, busy, owner, image, before, token, deck } = reward
  const compare = (c: Move, label: string) => `<div>
    <small>${label}</small>
    <b>${c.element} · ${c.name}</b>
    <strong>${combat(c)}</strong>
    <span>${c.desc}</span>
  </div>`
  return `<div class="fc-keepsake">
    <div class="fc-ken"><img src="${image}" alt="${token.name}"><div>
      <b>${owner} · ${token.place}　默契「${token.skill}」</b>
      <p>${token.story}</p>
    </div></div>
    <div class="fc-compare">
      ${compare(before, selected ? '原组牌' : '目前使用')}
      ${icon('next',20)}
      ${compare(token.card, selected ? '已装备的信物' : '换入信物')}
    </div>
    <div class="fc-note">${deck} · 第 ${slot + 1} 张战术牌　${busy ? '战斗进行中，本场结束后可更换。' : '信物牌全队共用，不影响邀约结局。'}</div>
    <div class="btns">
      <button class="ctl" onclick="G.close()">返回</button>
      ${busy ? '<button class="ctl gold" onclick="G.frontier()">继续战斗</button>' :
        `<button class="ctl" onclick="G.frontier(null,${token.id})">全部信物</button>
        <button class="ctl gold" onclick="G.useToken(${token.id},${selected})">${selected?'恢复原牌':'装备信物'}</button>`}
    </div></div>`
}
export const folio = { shelf, profile, steel, keepsake, collection }
