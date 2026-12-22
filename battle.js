/* 三封邀约 · 剧情战。SVG 坐标沿用同一个 960 × 440 舞台，点击、拖拽与特效共享坐标。 */
;(() => {
  const repeat = (n, cb) => Array.from({ length: n }, (_, i) => cb(i)).join('')
  const group = (tr, html, cls = '') => `<g transform="${tr}" class="${cls}">${html}</g>`
  const mirror = (art) => art + group('scale(-1 1)', art)
  const star = (x, y, r, clr = '#fff8d5') =>
    `<path fill="${clr}" transform="translate(${x} ${y}) scale(${r})" d="M0 -1Q.07 -.06 1 0Q.07 .06 0 1Q-.07 .06 -1 0Q-.07 -.06 0 -1"/>`
  const linear = (id, colors, h = false) =>
    `<linearGradient id="hb-${id}" x2="${h ? 1 : 0.25}" y2="${h ? 0.4 : 1}">${colors
      .split(' ')
      .map((c, i, ar) => `<stop offset="${i / (ar.length - 1)}" stop-color="#${c}"/>`)
      .join('')}</linearGradient>`
  const defs = `<defs>
    ${linear('gold', 'fffbd6 f8c883 a65735 ffdb91 fff6c4', true)}
    ${linear('night', 'd6dcff 7580cd 272457 131130 433689')}
    ${linear('fin', 'ecfaff 9d97ff 373165 343366 53469d 8fe3ff')}
    ${linear('aqua', 'e3ffff 72fff8 437ee8 52369e')}
    ${linear('sea', '80fff1 3a84ac 234570 171735 37578b')}
    ${linear('rose', 'fff6b7 f68c97 dc2a61 750d45 b73262')}
    ${linear('ember', 'fff8cc ffb057 e02838 590818 a51b32')}
    ${linear('ivory', 'fff8dc fff7ec efdbdc c7a3bc 916893')}
    <radialGradient id="hb-orb" cx=".35" cy=".28" r=".76">
      <stop stop-color="white"/><stop offset=".35" stop-color="#c7ffff"/><stop offset=".66" stop-color="#77e0ea"/><stop offset=".9" stop-color="#7086d4"/><stop offset="1" stop-color="#bcfffa"/>
    </radialGradient>
  </defs>`
  const bell = `<path d="M-5 -19Q0 -28 5 -19L8 -8H-8Z" fill="#f0406a"/><circle r="17" fill="url(#hb-gold)" stroke="#ffe9b6" stroke-width="2"/><path d="M-16 2 Q0 -3 16 2M0 3V16" fill="none" stroke="#572e51" stroke-width="2.6"/><circle cy="3" r="4" fill="#382446"/>${star(-6, -8, 5)}`
  function ray(open) {
    const wing = `<path d="M-33 -60 C-137 -10 -259 -68 -397 -152 Q-330 -33 -350 1L-306 -30 Q-294 26 -339 65L-268 30Q-253 76 -291 99Q-187 52 -64 123L-7 108Z" fill="url(#hb-fin)" stroke="#fbe0b7" stroke-width="2"/>
    <path d="M-370 -121Q-281 46 -31 71L-66 -41Q-113 -11 -222 -47L-146 -7Q-248 -14 -370 -121" fill="url(#hb-night)" stroke="#b2c9ff" stroke-width="2"/>
    <path d="M-310 -62Q-231 -27 -108 -19L-91 -6Q-236 -20 -310 -62M-253 -25L-213 -16 -237 -11Z" fill="url(#hb-gold)"/>
    <path d="M-334 -93Q-110 95 -32 19L-54 95Q-158 41 -256 52L-166 22Q-228 13 -334 -93Z" fill="#151432"/>
    <path d="M-366 -102 Q-265 91 -76 78 M-297 51 Q-214 12 -65 96" stroke="url(#hb-gold)" stroke-width="2" fill="none"/>
    <path d="M-317 23Q-220 44 -148 98Q-220 64 -350 87L-278 66" fill="url(#hb-fin)" opacity=".88"/>
    <path d="M-133 39Q-208 66 -221 140Q-169 105 -68 118" stroke="#f9c681" fill="url(#hb-night)"/>
    <path d="M-237 -1Q-191 11 -122 -9L-160 5L-151 22L-183 8Z" fill="url(#hb-aqua)"/>
    ${repeat(9, (i) => star(-286 + i * 23, 20 + i * 4, 3 + (i % 3), '#cfebff'))}
    ${star(-349, -93, 10)}${star(-145, 9, 12)}`
    return group(
      'translate(480 198)',
      `
      <path d="M20 45 Q352 189 403 -1 Q407 175 92 140 Q29 132 0 101" stroke="url(#hb-gold)" stroke-width="4" fill="url(#hb-night)"/>
      <path d="M101 140Q257 226 367 134Q323 213 253 199L283 186Q209 191 101 140" stroke="#8ddafe" fill="url(#hb-night)"/>
      ${mirror(`<g class="hb-fin">${wing}</g>`)}
      ${mirror(`<path d="M-8 -59Q-44 -168 -137 -162Q-64 -144 -85 -69L-134 -84Q-95 -32 -155 11L-86 8L-135 65L-79 57L-61 124L0 164V-63Z" fill="url(#hb-night)" stroke="#d4cafa" stroke-width="2"/>
      <path d="M0 -65 Q-53 -137 -119 -158Q-26 -145 0 -87M-78 -112Q-46 -110 -14 -17L-56 -42Z" fill="url(#hb-gold)"/>
      <path d="M-7 -25L-95 -61L-118 -37L-85 -17L-105 6L-68 25L-73 82L-1 157" fill="#16162e" stroke="#fbe5b9" stroke-width="2"/>
      <path d="M-16 -11 Q-60 -11 -94 -38 Q-64 3 -35 2Z" fill="#ff598d" stroke="#fff7d1" stroke-width="2"/>
      <path d="M-80 16L-43 41L-9 134L-48 106Z" fill="url(#hb-fin)" stroke="#9daded"/>
      ${star(-57, -14, 10)}
      `)}
      <path d="M0 -119L28 -49L0 16L-28 -49Z" stroke="#fbe3b4" stroke-width="2" fill="url(#hb-fin)"/>
      <path d="M0 -112V3L-23 -49Z" fill="#c1e2fe" opacity=".6"/>${star(0, -50, 13)}
      ${group('translate(0 47) scale(1.7)', open ? '<circle r="22" fill="url(#hb-rose)" stroke="#fce3bc" stroke-width="2"/>' + star(0, 0, 15) : bell)}
      ${open ? '' : `<path d="M-284 -66Q-237 45 -165 70Q-216 23 -251 -69M-284 -66Q-228 -21 -286 95" stroke="#cfa07a" stroke-width="4" fill="none"/>`}`,
    )
  }
  function shell(i, open) {
    const highlight = i === 1
    const upper = `<g>
      ${repeat(9, (j) =>
        group(
          'rotate(' + (j - 4) * 18 + ')',
          `<path d="M0 8 L-23 -84Q-23 -121 0 -135 Q23 -121 23 -84 L0 8" fill="url(#hb-sea)" stroke="#adebed" stroke-width="1.4"/>
      <path d="M0 -130Q-24 -94 0 -34L5 -100Z" fill="url(#hb-aqua)" opacity=".71"/>
      <path d="M-6 -110L0 -118L6 -110L0 -97Z" fill="url(#hb-gold)"/>`,
        ),
      )}
    </g>`
    return group(
      `translate(${480 + (i - 1) * 289} ${highlight ? 230 : 218}) scale(${highlight ? 1.2 : 0.89})`,
      `
      <ellipse cy="122" rx="154" ry="16" fill="#0a1a33" opacity=".65" stroke="#95ece2"/>
      ${highlight ? '<ellipse cy="120" rx="96" ry="12" stroke="#b5ffff" stroke-width="5" fill="#7ff7ff1c" class="hb-splash"/><ellipse cy="120" rx="146" ry="22" stroke="#85eeff" stroke-width="2.5" fill="none"/>' : ''}
      <path d="M-130 -9Q-138 -134 0 -143 Q138 -134 130 -9L103 85H-103Z" stroke="#8bbed5" stroke-width="3" fill="url(#hb-night)"/>
      ${upper}
      <path d="M-135 6 Q-138 -48 -76 -56 Q0 -159 76 -56 Q138 -48 135 6 L89 48H-89Z" fill="#152345" stroke="url(#hb-gold)" stroke-width="4"/>
      <path d="M-117 8Q0 -64 117 8 L84 73H-84Z" fill="#592652"/>
      ${
        highlight && !open
          ? `<path d="M-135 0 Q-134 -39 -71 -56Q0 -144 71 -56Q134 -39 135 0Q0 29 -135 0" fill="url(#hb-sea)" stroke="#ebb983"/>
      ${mirror('<path d="M-89 2L-70 30L-51 7 M-49 7L-28 42L-8 10" fill="#fff6e9"/>')}
      ${repeat(15, (j) => `<circle class="hb-bubble" style="--bi:${j}" cx="${(j % 2 ? -1 : 1) * (104 + ((j * 7) % 45))}" cy="${98 - j * 11}" r="${3.6 + (j % 5) * 1.45}" fill="#9ef9ff47" stroke="#c8ffff" stroke-width="2.2"/>`)}`
          : `<circle cy="-14" r="49" fill="${highlight ? 'url(#hb-rose)' : 'url(#hb-orb)'}" stroke="#f7fedb" stroke-width="2"/>${i === 0 ? '<ellipse cy="-14" rx="10" ry="32" fill="#101733"/>' + star(-12, -33, 8) : highlight ? star(0, -16, 28) : '<path d="M-5 -42V-6A14 10 -25 1 0 -2 -2L2 -29C30 -17 8 -22 23 -29Z" fill="#352658"/>'}`
      }
      ${mirror(`<path d="M0 39 Q-126 27 -166 -9L-136 50L-145 67Q-93 81 -60 97L-17 94L0 113" fill="url(#hb-sea)" stroke="#efc894" stroke-width="2"/>
      <path d="M-7 49L-130 26L-97 48L-132 45L-13 84Z" fill="url(#hb-aqua)" opacity=".6"/>
      ${repeat(6, (j) => `<circle cx="${-10 - j * 22}" cy="${34 - j * j * 0.76}" r="8" fill="url(#hb-orb)"/>`)}`)}
      <path d="M0 17L25 69L0 116L-25 69Z" fill="url(#hb-gold)"/><path d="M0 34L15 69L0 96L-15 69Z" fill="url(#hb-aqua)"/>
      ${i === 2 ? '<g fill="#fff3c0" font-size="36"><text x="74" y="-139">♪</text><text x="115" y="-103">♫</text></g>' : ''}`,
    )
  }
  function fox() {
    const mask = `${mirror(`
        <path d="M0 -104Q-45 -103 -59 -88 Q-78 -122 -145 -151 Q-140 -86 -110 -38L-137 20L-93 27L-113 46L-77 49Q-54 114 0 111" fill="url(#hb-ivory)" stroke="#fdd6a9" stroke-width="3"/>
        <path d="M-128 -128Q-132 -81 -106 -49L-75 -77Q-88 -103 -128 -128" fill="url(#hb-rose)"/>
        <path d="M-89 -56Q-45 -57 -15 -21L-62 -9L-103 -42L-80 -7L-35 21Q-86 14 -112 -9L-87 29L-45 37L-78 47L-41 69L-18 48L0 72V16" fill="url(#hb-rose)"/>
        <path d="M-101 -42 Q-35 -54 -11 11 Q-77 21 -101 -42" fill="#2b1537"/>
        <path d="M-78 -31Q-33 -38 -20 1Q-55 4 -78 -31" fill="url(#hb-gold)"/>
        <path d="M-52 -35L-41 -24L-43 -1L-55 -21Z" fill="#3a1536"/>
        ${star(-58, -26, 6)}
        <path d="M-122 23L-139 106" stroke="#f3af6c" stroke-width="4"/><path d="M-139 76L-164 134L-119 138Z" fill="url(#hb-rose)"/>
        ${group('translate(-138 76)', bell)}`)}
        <path d="M0 -83L25 -43L0 -12L-25 -43Z" fill="url(#hb-rose)"/>${star(0, -45, 14)}
        <path d="M-18 42Q0 37 18 42Q0 67 -18 42M0 53L-3 68H3Z" fill="#301844"/><path d="M-23 66Q-14 77 0 68Q14 77 23 66" fill="none" stroke="#391e45" stroke-width="3"/>`
    return group(
      'translate(480 201)',
      `
      ${mirror(`<g class="hb-fin">${repeat(4, (j) => group('rotate(' + (-28 - j * 28) + ' 0 50)', `<path d="M-34 70Q-103 -59 17 -181Q-1 -139 44 -84Q109 -16 16 92Z" fill="url(#hb-rose)" stroke="#f7b694" stroke-width="2"/><path d="M17 -181Q-51 -132 -56 -39L-23 -79L-15 -35L12 -78L40 -55Q-2 -148 17 -181" fill="url(#hb-ivory)"/>`))}</g>
      <path d="M-2 129Q-119 -1 -295 39T-440 -70 M-4 131Q-234 95 -259 142Q-291 212 -424 138" stroke="#ff346a" stroke-width="4" fill="none"/>`)}
      ${mask}
      ${mirror('<path d="M0 142Q-98 84 -87 139Q-74 197 0 137L-81 209L-27 190Z" stroke="#fcbd92" stroke-width="2" fill="url(#hb-rose)"/>')}
      ${group('translate(0 142) scale(1.35)', bell)}
      ${[-1, 1].map((d, i) => group(`translate(${d * 303} 25)`, group('scale(.55)', mask) + group('translate(0 78) scale(1.5)', bell) + `<circle class="hb-clue hb-clue${i}" cy="78" r="32" fill="#ffe09d"/>`)).join('')}
    `,
    )
  }
  function drake(open) {
    const wing = `<path d="M-34 -42C-145 -132 -284 -168 -406 -118Q-335 -34 -362 28L-296 -4Q-298 62 -344 112L-248 64Q-224 115 -255 154Q-146 88 -42 118Z" fill="url(#hb-night)" stroke="url(#hb-gold)" stroke-width="2.4"/>
      <path d="M-372 -98Q-252 -42 -62 56L-82 -24Q-184 -68 -372 -98Z" fill="url(#hb-ember)" opacity=".88"/>
      <path d="M-268 -68L-210 18M-192 -32L-146 54" stroke="#ffd58c" stroke-width="2.2"/>`
    const horn = `<path d="M-28 -86Q-96 -178 -62 -214Q-24 -166 -6 -98Z" fill="url(#hb-gold)" stroke="#fff4cc" stroke-width="1.8"/>`
    return group(
      'translate(480 206)',
      `
      ${mirror(`<g class="hb-fin">${wing}</g>${horn}`)}
      <path d="M0 -132L66 -68L88 26L48 134L0 166L-48 134L-88 26L-66 -68Z" fill="#1b0d1e" stroke="url(#hb-gold)" stroke-width="3"/>
      ${mirror('<path d="M-64 -52L-18 -18L-26 78L-76 22Z" fill="url(#hb-ember)" stroke="#ffcf8b" stroke-width="1.6"/>')}
      <path d="M-38 -74L0 -46L38 -74L22 -108L0 -94L-22 -108Z" fill="url(#hb-rose)" stroke="#ffe7b4" stroke-width="2"/>
      ${mirror('<path d="M-34 -68L-14 -56L-20 -46Z" fill="#fff8cf"/>')}
      ${open
        ? `<circle cy="18" r="46" fill="url(#hb-ember)" stroke="#fff6cf" stroke-width="3"/>${star(0, 18, 28, '#fff9dc')}`
        : `<path d="M0 -24L38 18L0 66L-38 18Z" fill="url(#hb-gold)" stroke="#fff3c4" stroke-width="2.2"/>
           <path d="M-278 -22Q-152 24 -36 18M278 -22Q152 24 36 18" stroke="#ffd48a" stroke-width="4" stroke-dasharray="10 6" fill="none"/>`}
      ${repeat(10, (i) => star(-250 + i * 55, -110 + (i % 3) * 42, 4 + (i % 3), '#ffd39b'))}`,
    )
  }
  const heroes = [
    null,
    { name: '紫弦', skill: '弦月穿心', gear: '星月长弓', enemy: '窃声鳐', scene: '防波堤', hp: 620 },
    { name: '璃歌', skill: '潮歌回响', gear: '潮汐法杖', enemy: '回声蚌', scene: '回音礁', hp: 720 },
    { name: '绯雪', skill: '千樱吹雪', gear: '长柄刃枪', enemy: '千灯纸狐', scene: '千灯鸟居', hp: 810 },
    { name: '焰姬', skill: '赤龙天陨', gear: '龙首权杖', enemy: '烬铠孽龙', scene: '黑曜熔窟', hp: 960 },
  ]
  const esc = (t) => String(t ?? '').replace(/[<>&"']/g, (x) => '&#' + x.charCodeAt() + ';')
  const reticle = `<svg aria-hidden="true" viewBox="-30 -30 60 60" fill="none" stroke="currentColor" stroke-width="1.8"><circle r="19"/><circle r="26" stroke-dasharray="12 6" opacity=".9"/><path d="M0 -30v15m0 30v15M-30 0h15m30 0h15"/></svg>`
  const arrow = `<svg aria-hidden="true" viewBox="0 0 26 26" fill="none" stroke="currentColor" stroke-width="1.7"><path d="M4 13h16M14 6l7 7-7 7"/></svg>`
  const shield = `<svg aria-hidden="true" viewBox="0 0 36 36"><path d="M18 2L4 7Q2 25 18 34Q34 25 32 7Z" fill="#9ceded44" stroke="#c0ffff" stroke-width="2"/>${star(18, 17, 9, '#c0ffff')}</svg>`
  const sigil = `<svg viewBox="-232 -232 464 464" class="hb-compass" stroke="currentColor" fill="none" aria-hidden="true">
    <circle r="203" stroke-width="1.7"/><circle r="181" stroke-dasharray="2 15"/><circle r="154" stroke-dasharray="14 6 2 6"/>
    ${repeat(32, (i) => group('rotate(' + i * 11.25 + ')', i % 4 ? '<path d="M0 -196V-212"/>' : '<path d="M-9 -203L0 -230L9 -203L0 -188Z"/>' + star(0, -205, 9)))}
    </svg>`
  const bonusText = (window.supportTips = [
    '',
    '射出月箭，照亮可攻击的弱点。',
    '潮汐回流，回满体力并抵挡一次受伤。',
    '灵枪穿刺，随后以枪身挡下一击。',
    '引下龙火陨星，造成 128 点伤害。',
    '以掌心红莲标记，下次命中再引爆 88 点伤害。',
    '月镜预示弱点，受击时抵挡并反射一次。',
    '疾风连斩，受伤的敌人额外受到 45 点伤害，并延长观察时机。',
    '大剑横扫，举剑抵挡一次伤害。',
  ])
  function battle(el, ctx) {
    const id = Number(ctx.id),
      h = heroes[id],
      aid = ctx.support,
      a = Number(aid?.id) || 0
    const bonus = Math.max(0, Math.min(10, Number(ctx.power) || 0))
    const asset = (i) => esc(ctx.asset('asset' + i + '.webp'))
    const face = (who) => `<img class="hb-face" alt="" src="${asset(who)}">`
    const contact = aid
      ? `<button class="hb-aid" title="${bonusText[a] || '协助攻击'}（快捷键 S）" aria-label="召唤${esc(aid.name)}支援" aria-keyshortcuts="S"><span><b>${esc(aid.name).split('·').pop()} · 支援</b><small>${esc(aid.skill || '协助攻击')}</small></span>${face(a)}</button>`
      : '<span></span>'
    const root = document.createElement('section')
    root.className = 'hb hb-' + id
    root.style.setProperty('--hb-art', 'url("' + ctx.asset('port' + [0, 0, 2, 1, 0][id] + '.jpg') + '")')
    root.innerHTML = `
    <div class="hb-head">
      <div class="hb-hero">${face(id)}<span><b>${h.name} <i>${bonus ? '+' + bonus + '%' : ''}</i></b><em aria-label="体力 3/3">♥ ♥ ♥</em></span></div>
      <div class="hb-boss">
        <span><small>${h.scene}</small><strong>${h.enemy}</strong><small class="hb-round">回合 1</small></span>
        <div class="hb-health"><i></i></div>
        <output></output>
      </div>
      ${contact}
    </div>
    <div class="hb-scene">${sigil}
      <div class="hb-board">
        <svg class="hb-stage" viewBox="0 0 960 440" aria-label="${h.enemy}">${defs}<g class="hb-monster"></g></svg>
        <div class="hb-extras"></div><div class="hb-targets"></div>
        <div class="hb-impact"></div>
      </div>
      <div class="hb-hit" aria-live="polite"></div>
    </div>
    <div class="hb-console"><div class="hb-instruct" aria-live="polite"></div><div class="hb-actions"></div></div>`
    el.replaceChildren(root)
    const $ = (s) => root.querySelector('.hb-' + s)
    let live = true,
      locked = false,
      finished = false,
      assisted = false,
      caught = false
    let fireMark = false
    let hp = h.hp,
      life = 3,
      turn = 1,
      steps = [],
      pulse = 0,
      currentScene = '',
      drag = null
    const flags = {},
      timers = new Set()
    const later = (fn, ms) => {
      const t = setTimeout(() => {
        timers.delete(t)
        if (live) fn()
      }, ms)
      timers.add(t)
      return t
    }
    const sfx = (k) => ctx.sfx?.(k)
    const fx = (who, x, y) => {
      const b = $('board').getBoundingClientRect()
      const trigger = ctx.weaponFx || window.weaponFx
      if (trigger) trigger(who, b.left + (x * b.width) / 960, b.top + (y * b.height) / 440)
    }
    function update() {
      $('round').textContent = hp ? '回合 ' + turn : '击破'
      $('health').firstChild.style.width = (100 * hp) / h.hp + '%'
      $('boss').querySelector('output').textContent = hp + ' / ' + h.hp
      const heart = $('hero').querySelector('em')
      heart.innerHTML = '♥ '.repeat(life) + '<span>' + '♥ '.repeat(3 - life) + '</span>'
      heart.setAttribute('aria-label', '体力 ' + life + '/3')
      if (aid) $('aid').disabled = assisted || locked || finished
      root.querySelectorAll('[data-hb]').forEach((b) => (b.disabled = locked))
      root.classList.toggle('hb-busy', locked)
    }
    function draw(open = false) {
      $('monster').innerHTML = id === 1 ? ray(open) : id === 2 ? repeat(3, (i) => shell(i, open)) : id === 4 ? drake(open) : fox()
    }
    const pt = (x, y) => `left:${x / 9.6}%;top:${y / 4.4}%`
    const skill = (name, desc, x, y, run, style = '') => ({ name, desc, x, y, run, style })
    const cmd = (name, desc, run, style = '') => skill(name, desc, null, null, run, style)
    function action(index) {
      if (locked || !live) return
      const opt = steps[index]
      if (!opt) return
      sfx('tap')
      opt.run(opt.x, opt.y)
    }
    function render(title, speech, choices, extras = '', scene = '') {
      locked = false
      steps = choices
      currentScene = scene
      if (scene !== 'timing') cancelAnimationFrame(pulse)
      $('extras').innerHTML = extras
      root.dataset.battleScene = scene
      $('instruct').innerHTML = `<div class="hb-call">${title}</div><div class="hb-sub">${speech}</div>`
      const targetMarkup = choices
        .map(({ x, y, name, style }, i) =>
          x !== null
            ? `<button class="hb-point ${style}" data-hb="${i}" style="${pt(x, y)}" aria-label="瞄准${name}">${reticle}<i>${String.fromCharCode(65 + i)}</i></button>`
            : '',
        )
        .join('')
      $('targets').innerHTML = targetMarkup
      $('actions').innerHTML = choices
        .map(
          ({ name, desc, style, x }, i) => `<button class="hb-act ${style}" data-hb="${i}">
        ${x !== null ? '<i>' + String.fromCharCode(65 + i) + '</i>' : ''}<span><b>${name}</b>${desc ? '<small>' + desc + '</small>' : ''}</span>${x === null ? arrow : ''}</button>`,
        )
        .join('')
      update()
    }
    function clearControls() {
      locked = true
      update()
      cancelAnimationFrame(pulse)
    }
    function anim(target, cls, ms) {
      target.classList.remove(cls)
      void target.clientHeight
      target.classList.add(cls)
      later(() => target.classList.remove(cls), ms)
    }
    function message(t, sub) {
      $('hit').innerHTML = '<b>' + t + '</b><small>' + sub + '</small>'
      anim($('hit'), 'hb-shown', 1000)
    }
    function hit(x, y, damage, name, next, who = id) {
      clearControls()
      const ignite = fireMark && who === id
      if (ignite) {
        fireMark = false
        $('aid').querySelector('small').textContent = '已引爆'
        later(() => fx(5, x, y), 150)
      }
      const loss = globalThis.StarportRules?.('trial.hit',{hp,damage,bonus,ignite}) ??
        (damage === 'finish' ? hp : Math.min(hp - 1, Math.round(damage * (1 + bonus / 100)) + (ignite ? 88 : 0)))
      fx(who, x, y)
      later(() => {
        hp = Math.max(0, hp - loss)
        update()
        sfx('weapon'+who)
        $('impact').innerHTML =
          `<div style="${pt(x, y)}">${repeat(12, (i) => '<i style="--a:' + i * 30 + 'deg"></i>')}</div>`
        message((ignite ? '红莲引爆 · ' : '') + name, '− ' + loss)
        anim($('stage'), 'hb-recoil', 500)
        if (!hp && !finished) {
          // The hit, the first-win grant and the story bookmark are one
          // checkpoint. The victory animation is safe to skip or close.
          finished = true
          ctx.settle({ ...flags })
          root.classList.add('hb-defeated')
        }
      }, 240)
      later(() => {
        $('impact').replaceChildren()
        locked = false
        update()
        next()
      }, 1210)
    }
    function hurt(text, next) {
      clearControls()
      const guard = globalThis.StarportRules?.('trial.guard',{assisted,caught,aid:a,life})
      const defend = guard?.defend ?? (assisted && !caught && [2, 3, 6, 8].includes(a))
      if (defend) caught = true
      else life = guard?.life ?? Math.max(1, life - 1)
      update()
      anim($('stage'), 'hb-lunge', 550)
      later(() => {
        anim(root, defend ? 'hb-ward' : 'hb-hurt', 560)
        sfx(defend ? 'magic' : 'hit')
        message(defend ? esc(aid.name) + ' · 援护' : text, defend ? '抵消伤害' : '− 1 ♥')
      }, 220)
      if (defend && a === 6) later(() => hit(480, 205, 72, '月镜反击', next, 6), 775)
      else later(next, 1175)
    }
    function aidAction() {
      if (!aid || locked || assisted || finished || !live || drag) return
      const timing = currentScene === 'timing'
      assisted = true
      root.classList.add('hb-supported')
      if ([1, 6].includes(a)) root.classList.add('hb-sight')
      if (a === 7) root.classList.add('hb-slow')
      if (a === 2) life = 3
      if (a === 5) fireMark = true
      const previous = $('instruct').innerHTML
      $('instruct').innerHTML =
        `<div class="hb-call">${esc(aid.name)} · ${esc(aid.skill)}</div><div class="hb-sub">${bonusText[a] || '协助攻击'}</div>`
      $('aid').querySelector('small').textContent = '已支援'
      hit(
        480,
        205,
        a === 4 ? 128 : a === 7 && hp < h.hp ? 108 : a === 3 ? 86 : a === 5 ? 30 : 63,
        esc(aid.skill),
        () => {
          $('instruct').innerHTML = previous
          if (timing) beginTiming()
          if (a === 5) $('aid').querySelector('small').textContent = '红莲已标记'
          if (a === 6 && turn === 1)
            ctx.toast?.(
              [
                '',
                '射翼会扫尾，射钟会引发声浪',
                '水纹从中间向外扩散，盯住中间的蚌壳',
                '右边铃铛先闪，左边在模仿她',
                '劈碎翼链可夺金链，贯喉可断黑炎蓄势',
              ][id],
            )
        },
        a,
      )
    }
    function victory() {
      sfx('win')
      const loot =
        id === 1
          ? flags.item === '灯'
            ? '琥珀灯'
            : '八音簧'
          : id === 2
            ? flags.shell + '贝壳'
            : id === 4
              ? flags.core === '锁'
                ? '黑金龙纹链'
                : '赤龙温火晶'
              : flags.first === '右'
                ? '狐狸面具'
                : '画须彩墨'
      const subtitle =
        id === 1
          ? flags.item === '灯'
            ? '「船主把最后一盏灯送给我们了。」'
            : '「最后这几个拍子，你可别又提前松手。」'
          : id === 2
            ? flags.protect === '护琴'
              ? '「琴没事。说好了，今晚你弹。」'
              : '「琴只剩三个音了。这下你得想想法子。」'
            : id === 4
              ? flags.core === '锁'
                ? '「这截金链还烫着……回寝宫后，你想扣在谁手腕上？」'
                : '「龙火烧得浑身发烫……过来，替本王把后背的暗扣解开。」'
              : flags.rope === '连'
                ? '「一整根红线。给你牵着，别弄丢了。」'
                : '「一人一截。还去逛夜市吗？」'
      render(
        '与' + h.name + '并肩获胜',
        subtitle,
        [
          cmd(
            '继续赴约',
            '',
            () => {
              clearControls()
              ctx.done()
            },
            'hb-prime',
          ),
        ],
        '',
        'win',
      )
      $('extras').innerHTML =
        `<div class="hb-prize"><div>战斗胜利</div><strong>${loot}</strong><small>已收进今晚的行囊</small></div>`
    }
    function finisher(msg) {
      turn = 3
      draw(true)
      const action = [
        null,
        ['腹甲已露出', '射穿腹甲', 480, 245],
        ['核心浮出水面', '击碎蚌心', 480, 210],
        ['符纸现形', '刺穿符纸', 480, 343],
        ['逆鳞火核洞开', '降下赤龙天陨', 480, 224],
      ][id]
      render(action[0], msg, [
        skill(
          h.skill,
          h.gear + ' · ' + action[1],
          action[2],
          action[3],
          (x, y) => hit(x, y, 'finish', h.skill, victory),
          'hb-prime hb-good',
        ),
      ])
    }
    function startRay() {
      render('点中一个部位，救下灯船或乐曲', '紫弦  「只够一箭！瞄准左翼的绳结，还是它喉咙里的钟？」', [
        skill(
          '射开左翼',
          '救下灯船',
          245,
          184,
          (x, y) => {
            flags.item = '灯'
            hit(x, y, 200, '弦月 · 断索', rayResponse)
          },
          'hb-teal',
        ),
        skill(
          '击碎喉钟',
          '夺回乐曲',
          480,
          245,
          (x, y) => {
            flags.item = '曲'
            hit(x, y, 200, '月弓 · 破音', rayResponse)
          },
          'hb-gold',
        ),
      ])
    }
    const isWing = () => flags.item === '灯'
    let slow = false,
      windowOpen = false
    function rayResponse() {
      turn = 2
      draw(true)
      anim($('stage'), 'hb-lunge', 500)
      render(
        isWing() ? '尾刃破雾而来' : '喉钟碎裂，声浪倒卷',
        isWing()
          ? '紫弦  「灯船脱险了！它听得见我的弓，借我一个别的声音。」'
          : '紫弦  「乐曲回来了。小心，它要把钟声吐回来！」',
        [
          cmd('反击', '把握时机 · 高伤害', beginTiming, 'hb-prime'),
          cmd('掩护', isWing() ? '架盾锁住尾索' : '架盾瞄准双鳍', () => guard(false)),
        ],
      )
    }
    function beginTiming() {
      cancelAnimationFrame(pulse)
      const ring = `<div class="hb-gauge">${isWing() ? '尾刃' : '声浪'}<i></i><b></b></div>`
      const safe = assisted && a === 7
      windowOpen = false
      render(
        '等白环与金圈重合时反击',
        '光环会反复收缩。变青时按下反击，错过可等下一轮。',
        [
          cmd(
            '反击',
            '',
            () => {
              if (windowOpen)
                hit(480, 244, 252, isWing() ? '折刃反击' : '回音反击', () =>
                  finisher('紫弦  「漂亮！它翻过来了。最后一箭交给我！」'),
                )
              else hurt('未能截击', () => guard(true))
            },
            'hb-prime',
          ),
          cmd(slow ? '恢复速度' : '慢放', '', () => {
            slow = !slow
            beginTiming()
          }),
          cmd('转为掩护', '', () => guard(false)),
        ],
        ring,
        'timing',
      )
      const gauge = $('extras').querySelector('.hb-gauge')
      const start = performance.now()
      function check(now) {
        if (!live || locked || currentScene !== 'timing') return
        const k = ((now - start) / ((slow ? 4850 : 2500) * (safe ? 1.4 : 1))) % 1
        const scale = 2.4 - 2 * k
        windowOpen = Math.abs(scale - 1) < (safe ? 0.36 : 0.25)
        gauge.style.setProperty('--hb-scale', scale)
        gauge.classList.toggle('hb-ready', windowOpen)
        $('actions').firstChild.classList.toggle('hb-go', windowOpen)
        pulse = requestAnimationFrame(check)
      }
      pulse = requestAnimationFrame(check)
    }
    function guard(miss) {
      const wing = isWing()
      anim(root, 'hb-ward', 600)
      sfx('magic')
      if (wing) {
        render(
          miss ? '补救 · 点中尾索' : '潮盾架起 · 尾刃陷住了',
          miss ? '紫弦  「我给你拉住了。轮到你瞄准！」' : '绷紧的尾索露出了破绽，把它钉住。',
          [
            skill(
              '牵制尾刃',
              '瞄准尾索',
              767,
              332,
              (x, y) => hit(x, y, 146, '穿云钉尾', () => finisher('紫弦  「趁它动弹不得，给它最后一击！」')),
              'hb-good',
            ),
          ],
        )
      } else {
        const active = miss ? [480, 480] : [247, 713]
        function fins() {
          render(
            miss ? '补救 · 在盾上敲两下' : '依次射破两枚共鸣鳍',
            miss ? '紫弦握住你的手，轻轻敲了两下。跟着她再来。' : '两枚共鸣鳍露在了潮盾外。点选发光部位。',
            (miss ? [active[0]] : active).map((x, i) =>
              skill(
                miss ? (active.length === 2 ? '第一下' : '第二下') : x < 480 ? '左鳍' : '右鳍',
                '',
                x,
                miss ? 224 : 198,
                () => {
                  active.splice(i, 1)
                  hit(x, miss ? 224 : 198, 83, miss ? '回声' : '断鳍', () =>
                    active.length ? fins() : finisher('倒卷的声浪掀翻巨鳐，紫弦已经拉满了弓。'),
                  )
                },
                'hb-good',
              ),
            ),
            miss ? '<div class="hb-guard">' + shield + '</div>' : '',
          )
        }
        fins()
      }
    }
    function startShell() {
      function choose(i) {
        flags.shell = i === 1 ? '蓝' : '白'
        const pierce = () => hit(480, 214, 225, '潮杖 · 水矛', tide)
        if (i === 1) return pierce()
        fx(id, 191 + i * 289, 206)
        hurt(i === 0 ? '倒影破碎' : '倒灌加剧', () => {
          render(
            '泡沫正从中间往外涌',
            i === 0 ? '璃歌  「打中倒影了。快刺穿中间的蚌壳！」' : '歌停了，水却涨得更快。璃歌撬开了中间的蚌壳。',
            [skill('补一击', '水矛穿心', 480, 227, pierce, 'hb-good')],
          )
        })
      }
      render(
        '找出让海水倒灌的心脏',
        '璃歌  「别打正在唱歌的那只，看看哪只蚌身下冒着泡沫。」',
        ['左蚌', '中蚌', '右蚌'].map((s, i) =>
          skill(s, ['碧瞳', '闭壳', '歌声'][i], 191 + i * 289, 278, () => choose(i), i === 1 ? 'hb-good' : ''),
        ),
      )
    }
    function tide() {
      turn = 2
      draw(true)
      const paths = `<svg viewBox="0 0 960 440" class="hb-tides">${group('translate(480 0)', mirror('<path d="M0 190Q-70 314 -345 269" stroke="#75effc" stroke-dasharray="18 22" stroke-width="20" fill="none"/>'))}</svg>`
      const choices =
        '<div class="hb-protect" style="' +
        pt(160, 225) +
        '"><img alt="璃歌" src="' +
        asset(2) +
        '"></div>' +
        '<div class="hb-protect" style="' +
        pt(800, 225) +
        '"><svg viewBox="0 0 120 120" role="img" aria-label="舞台钢琴">' +
        '<path d="M12 46L92 10L99 12L21 49Z M27 60L32 111H37L37 62 M86 62V110H92L98 62" fill="#dec495"/>' +
        '<path d="M20 49L93 19V49ZM13 49H107V86H13Z" fill="#382642" stroke="#e8cf85" stroke-width="2"/>' +
        '<path d="M24 57H96M56 53H64" stroke="#e8cf85" stroke-width="2"/>' +
        repeat(12, (x) => '<rect x="' + (18 + x * 7) + '" y="64" width="6" height="16" fill="#fff1ce"/>') +
        repeat(11, (x) =>
          [2, 6, 9].includes(x)
            ? ''
            : '<rect x="' + (23 + x * 7) + '" y="64" width="4" height="9" fill="#231633"/>',
        ) +
        '</svg></div>'
      const def = (self) => {
        flags.protect = self ? '护她' : '护琴'
        anim(root, 'hb-ward', 600)
        hit(480, 220, 218, self ? '逆潮' : '浮浪', () =>
          finisher(self ? '她反转了水流，钢琴却被海水淹到。' : '钢琴浮起来了。璃歌潜入蚌底，举起了潮汐杖。'),
        )
      }
      render(
        '潮水分成两路，只够护住一边',
        '把潮汐盾拖向左侧璃歌或右侧钢琴，也可直接点选。',
        [
          skill('护住璃歌', '反转水流', 160, 314, () => def(true), 'hb-teal'),
          skill('保住钢琴', '托起舞台', 800, 314, () => def(false), 'hb-gold'),
        ],
        paths + choices + `<button aria-label="拖动潮汐盾" class="hb-drag">${shield}</button>`,
        'tide',
      )
    }
    function foxStart() {
      const choose = (right) => {
        flags.first = right ? '右' : '左'
        if (right) hit(783, 303, 208, '灵枪 · 破相', foxRope)
        else
          hurt('纸狐焚符', () =>
            render('护符落在了纸狐身上', '绯雪  「真身在右边！还我一张新的！」', [
              skill('再交护符', '右侧真身', 783, 303, (x, y) => hit(x, y, 195, '灵枪 · 识破', foxRope), 'hb-good'),
            ]),
          )
      }
      const replay = () => {
        $('board').classList.remove('hb-flashing')
        void $('board').offsetWidth
        $('board').classList.add('hb-flashing')
      }
      render('找出先亮的铃铛，交出护符', '绯雪  「纸狐会模仿我，先亮的才是真的。看两边的小狐狸！」', [
        skill('交给左边', '', 177, 303, () => choose(false)),
        skill('交给右边', '', 783, 303, () => choose(true), 'hb-good'),
        cmd('重看铃光', '', replay),
      ])
      replay()
    }
    function foxRope() {
      turn = 2
      $('board').classList.remove('hb-flashing')
      const correct = flags.first === '右'
      $('monster')
        .querySelectorAll('.hb-clue')
        .forEach((p) => (p.style.opacity = '0'))
      const cut = () => {
        flags.rope = '断'
        hit(301, 311, 243, '风刃断线', () => finisher('绯雪挣开短线，枪锋挑起了那张缚灵符。'))
      }
      render(
        '红线收紧，选一个突破口',
        (correct ? '你接到了她抛来的狐狸面具。' : '护符生效了。') + '红线却缠上绯雪的手腕，怎么解？',
        [skill('斩断红线', '分成两截', 301, 311, cut, 'hb-prime'), cmd('反缠纸狐', '记住亮灯顺序', pillars)],
      )
    }
    function pillars() {
      const order = Math.random() < 0.5 ? [0, 1] : [1, 0]
      let pos = 0
      const art = () =>
        '<svg viewBox="0 0 960 440" class="hb-pillars">' +
        [0, 1]
          .map((i) =>
            group(
              'translate(' + (i ? 820 : 140) + ' 248)',
              `<path d="M-36 162V-77L-55 -103H55L36 -77V162Z" stroke="#d5998c" stroke-width="3" fill="url(#hb-night)"/><path d="M-47 155H47M-49 -106H49M-30 -82H30" stroke="#f5d09c" stroke-width="7"/><path d="M0 -52L16 -26L0 7L-16 -26Z" fill="#a1758f"/><circle cy="-26" r="42" fill="#fff2b1" class="hb-flare hb-flare${order.indexOf(i)}"/>`,
            ),
          )
          .join('') +
        '</svg>'
      function press(i) {
        if (i !== order[pos]) {
          flags.rope = '断'
          return hurt('顺序有误', () => finisher('绯雪自己斩开红线，纸狐翻身露出了符纸！'))
        }
        pos++
        if (pos === 2) {
          flags.rope = '连'
          return hit(480, 343, 303, '红线阵', () => finisher('一整根红线绊倒纸狐，腹底的符纸露出来了。'))
        }
        anim(root, 'hb-ward', 460)
        ask()
      }
      function ask() {
        render(
          pos === 0 ? '按金光闪过的顺序点两根石柱' : '第一根石柱已缠好',
          '绯雪  「要是选错先后，我只能把线斩断啦。」',
          [
            ...[0, 1].map((i) =>
              skill(i ? '右柱' : '左柱', '', i ? 820 : 140, 320, () => press(i), i === order[pos] ? 'hb-good' : ''),
            ),
            cmd('重放顺序', '', () => {
              pos = 0
              ask()
            }),
          ],
          art(),
          'pillar',
        )
      }
      ask()
    }
    function halo(n) {
      root.querySelectorAll('[data-hb]').forEach((p) => p.classList.toggle('hb-focus', p.dataset.hb === n))
    }
    function dragging(e) {
      if (!drag || e.pointerId !== drag.id) return
      drag.el.style.transform =
        'translate(calc(-50% + ' + (e.clientX - drag.x) + 'px),calc(-50% + ' + (e.clientY - drag.y) + 'px))'
      const b = $('board').getBoundingClientRect()
      const p = (e.clientX - b.left) / b.width
      drag.choice = p < 0.39 ? '0' : p > 0.61 ? '1' : undefined
      halo(drag.choice)
    }
    root.addEventListener('pointerdown', (e) => {
      const shield = e.target.closest('.hb-drag')
      if (!shield || locked || !live || drag) return
      drag = { id: e.pointerId, el: shield, x: e.clientX, y: e.clientY }
      shield.setPointerCapture(e.pointerId)
    })
    root.addEventListener('pointermove', dragging)
    root.addEventListener('pointerup', (e) => {
      if (!drag || drag.id !== e.pointerId) return
      dragging(e)
      const { el: handle, choice } = drag
      drag = null
      handle.style.transform = ''
      if (choice !== undefined) action(+choice)
      else ctx.toast?.('将潮汐盾拖向左右，或点选一个保护目标')
    })
    root.addEventListener('pointercancel', () => {
      if (drag) {
        drag.el.style.transform = ''
        drag = null
        halo()
      }
    })
    root.addEventListener('click', (e) => {
      if (!live || locked || drag) return
      const pick = e.target.closest('[data-hb]')
      if (pick) action(+pick.dataset.hb)
      else if (e.target.closest('.hb-aid')) aidAction()
    })
    for (const ev of ['pointerover', 'focusin'])
      root.addEventListener(ev, (e) => {
        if (!drag && !locked) halo(e.target.closest('[data-hb]')?.dataset.hb)
      })
    for (const ev of ['pointerleave', 'focusout'])
      root.addEventListener(ev, () => {
        if (!drag) halo()
      })
    const hotkey = (e) => {
      if (
        !live ||
        locked ||
        drag ||
        e.repeat ||
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        e.isComposing ||
        document.querySelector('dialog[open]') ||
        e.target.closest?.('input,select,textarea')
      )
        return
      const key = e.key.toLowerCase()
      if ((key === 's' || key === 'q') && aid) {
        e.preventDefault()
        aidAction()
        return
      }
      if ((e.key === ' ' || e.key === 'Enter') && !e.target?.closest?.('button')) {
        if (currentScene === 'timing' || steps.length === 1) {
          e.preventDefault()
          action(0)
          return
        }
      }
      const index = { 1: 0, 2: 1, 3: 2, a: 0, b: 1, c: 2 }[key]
      if (Number.isInteger(index) && steps[index]) {
        e.preventDefault()
        action(index)
      }
    }
    window.addEventListener?.('keydown', hotkey)
    function drakeTurn2() {
      turn = 2
      render(
        '孽龙仰首蓄吐黑炎！瞄准喉心打断，或硬抗余波反扑',
        '焰姬  「敢在本王面前玩火？看准它喉间亮起的逆鳞（也可按 S 唤伙伴支援）！」',
        [
          skill(
            '贯喉破焰',
            '精准打断黑炎蓄势',
            480,
            148,
            (x, y) =>
              hit(x, y, 360, '龙杖 · 破逆鳞', () =>
                finisher('焰姬  「跪下吧——这一击，连灰都不会留！」'),
              ),
            'hb-good',
          ),
          cmd(
            '龙翼障壁 · 焚心反扑',
            '承受余波，倾泻近身龙焰',
            () =>
              hurt('黑炎冲击', () =>
                hit(480, 224, 390, '红莲 · 贴身焚灭', () =>
                  finisher('焰姬  「弄乱本王的寝衣……拿命来偿！」'),
                ),
              ),
          ),
        ],
      )
    }
    function drakeStart() {
      render(
        '点选击破部位，夺取今晚带回寝宫的战利品',
        '焰姬  「盯紧了——先扯断它左翼的黑金锁链，还是轰出它右翼的温火晶？」',
        [
          skill(
            '轰断翼骨金链',
            '夺取黑金龙纹链',
            228,
            184,
            (x, y) => {
              flags.core = '锁'
              hit(x, y, 310, '赤龙 · 断金锁', drakeTurn2)
            },
            'hb-teal',
          ),
          skill(
            '灼穿右翼火脉',
            '夺取赤龙温火晶',
            732,
            184,
            (x, y) => {
              flags.core = '晶'
              hit(x, y, 330, '赤龙 · 夺火晶', drakeTurn2)
            },
          ),
        ],
      )
    }
    draw()
    if (id === 1) startRay()
    else if (id === 2) startShell()
    else if (id === 4) drakeStart()
    else foxStart()
    return () => {
      window.removeEventListener?.('keydown', hotkey)
      live = false
      cancelAnimationFrame(pulse)
      timers.forEach(clearTimeout)
      timers.clear()
      root.remove()
    }
  }
  window.mountBattle = battle
})()
